import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { storedSecret } from '../../shared/secrets.ts';
import {
  getSettings, tgApi, normalizeFileName, upsertChannel, removeChannel,
  shortName, isBotAdmin, sendLog, shortenUrl,
  forceJoinCheck, forceJoinPrompt, startCleanTracking, flushCleanTracking,
} from '../../shared/telegram.ts';
import { searchIndex, closeMatches, searchScope, countScope } from '../../shared/search.ts';
import { orderResults, buildListing, byLanguage } from '../../shared/botSearch.ts';
import { botLang, t } from '../../shared/i18n.ts';
import { createStreamLink, streamUrls, appBaseUrl } from '../../shared/tglinks.ts';
import { searchTeraBox } from '../../shared/teraboxSearch.ts';
import { getBridgeConfig, bridgeReady, bridgeStreamUrl } from '../../shared/bridge.ts';

const MAX_STORE = 300;

// Channel access na ho to bhi file mile: bridge (MTProto) se stream/download link
async function bridgeFallback(base44, settings, ur, req, reason) {
  if (!/not enough rights|have no rights|chat not found|CHAT_WRITE_FORBIDDEN|Forbidden|MESSAGE_ID_INVALID|message to copy/i.test(String(reason || ""))) return null;
  try {
    const file = ur.file_index_id ? await base44.asServiceRole.entities.FileIndex.get(ur.file_index_id) : null;
    if (!file) return null;
    const cfg = await getBridgeConfig(base44);
    if (!bridgeReady(cfg)) return null;
    await bridgeStreamUrl(cfg, { chat_id: file.chat_id, message_id: file.message_id, file_name: file.file_name });
    const link = await createStreamLink(base44, settings, file);
    return streamUrls(appBaseUrl(req), link.token);
  } catch (e) {
    return null;
  }
}

export default async function(req) {
  let base44 = null;
  try {
    base44 = createClientFromRequest(req);
    let publicId = "";
    try { publicId = new URL(req.url).searchParams.get("bot") || ""; } catch (e) {}
    const settings = await getSettings(base44, publicId);
    if (!settings || !settings.bot_token) return Response.json({ ok: true });

    // Telegram hi ye header bhejta hai jab setWebhook me secret_token diya gaya ho.
    // Match na kare to update forged hai — parse karne se pehle reject.
    const secret = String(settings.webhook_secret || "");
    const got = req.headers.get("X-Telegram-Bot-Api-Secret-Token") || "";
    if (!secret || got !== secret) {
      console.warn("telegramWebhook: rejected update — missing/invalid secret token");
      return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }

    const update = await req.json();
    startCleanTracking(settings);

    if (update.callback_query) {
      await handleCallback(base44, settings, req, update.callback_query);
      return Response.json({ ok: true });
    }

    if (update.channel_post) {
      await indexChannelPost(base44, settings, update.channel_post);
      return Response.json({ ok: true });
    }
    if (update.edited_channel_post) return Response.json({ ok: true });

    if (update.my_chat_member) {
      const mc = update.my_chat_member;
      const status = mc.new_chat_member && mc.new_chat_member.status;
      if (mc.chat && mc.chat.type === "channel") {
        if (["member", "administrator", "creator"].includes(status)) {
          await upsertChannel(base44, settings, mc.chat);
        } else if (["left", "kicked"].includes(status)) {
          await removeChannel(base44, settings, mc.chat.id);
        }
      }
      return Response.json({ ok: true });
    }

    const msg = update.message;
    if (!msg || !msg.from) return Response.json({ ok: true });
    if (msg.from.is_bot) return Response.json({ ok: true });

    const userRecord = await upsertBotUser(base44, msg.from);
    if (userRecord && userRecord.banned) {
      try {
        await tgApi(settings.bot_token, "sendMessage", {
          chat_id: msg.chat.id,
          text: t(botLang(settings), "banned"),
        });
      } catch (e) {}
      return Response.json({ ok: true });
    }

    const text = msg.text || "";
    if (text.startsWith("/")) {
      await handleCommand(base44, settings, req, msg, text);
      return Response.json({ ok: true });
    }
    if (text) {
      await handleSearch(base44, settings, req, msg, text);
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("webhook error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  } finally {
    if (base44) {
      try { await flushCleanTracking(base44); } catch (e) {}
    }
  }
}

async function upsertBotUser(base44, from) {
  const tid = String(from.id);
  const page = await base44.asServiceRole.entities.BotUser.filter({ telegram_id: tid }, { limit: 1 });
  const data = {
    first_name: from.first_name || "",
    username: from.username || "",
    last_seen: new Date().toISOString(),
  };
  if (page.items.length) {
    const rec = page.items[0];
    await base44.asServiceRole.entities.BotUser.update(rec.id, data);
    return { ...rec, ...data };
  }
  return await base44.asServiceRole.entities.BotUser.create({ telegram_id: tid, ...data });
}

function helpText(isAdmin) {
  const common = [
    "🔍 <b>Commands</b>",
    "/start — bot alive + welcome",
    "/info — bot info",
    "/connect — group/channel me add karne ke links",
    "/refer — invite link + free unlock",
    "/imdb &lt;naam&gt; — movie info",
    "/id — aapki Telegram ID",
  ];
  const admin = [
    "",
    "🛠 <b>Admin commands</b>",
    "/stats — bot stats",
    "/users — total users + recent",
    "/chats — indexed channels",
    "/index — file message pe reply karke index karo",
    "/link — post ka link nikaalo (reply)",
    "/broadcast — reply ya text se sabko bhejo",
    "/ban &lt;id&gt; · /unban &lt;id&gt;",
    "/filter on|off — auto-filter toggle",
  ];
  return (isAdmin ? [...common, ...admin] : common).join("\n");
}

async function handleCommand(base44, settings, req, msg, raw) {
  const token = settings.bot_token;
  const chatId = msg.chat.id;
  const userId = String(msg.from.id);
  const [head, ...rest] = raw.split(/\s+/);
  const cmd = head.slice(1).split("@")[0].toLowerCase();
  const args = rest.join(" ").trim();
  const admin = isBotAdmin(settings, userId);
  const reply = (text, extra = {}) => tgApi(token, "sendMessage", {
    chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra,
  });

  if (cmd === "start") {
    if (args.startsWith("getfile_")) await handleGetFile(base44, settings, req, msg, args.slice(8));
    else if (args.startsWith("ref_")) await handleReferral(base44, settings, msg, args.slice(4));
    else await sendWelcome(base44, settings, msg);
    return;
  }
  if (cmd === "help") { await reply(helpText(admin)); return; }
  if (cmd === "id") { await reply(`🆔 Aapki Telegram ID: <code>${userId}</code>`); return; }

  if (cmd === "connect") {
    const botLink = settings.bot_username ? `https://t.me/${settings.bot_username}?startgroup=true` : "";
    const channelLink = settings.channel_username ? `https://t.me/${settings.channel_username}` : "";
    const lines = ["🔗 <b>Connect</b>", "Bot ko apne group/channel me add karo:"];
    if (botLink) lines.push(botLink);
    if (channelLink) lines.push(`📢 Channel: ${channelLink}`);
    if (!botLink && !channelLink) lines.push("Pehle Admin > Setup me bot username aur channel set karo.");
    const keyboard = [];
    if (botLink) keyboard.push([{ text: "➕ Add to group", url: botLink }]);
    if (channelLink) keyboard.push([{ text: "📢 Join channel", url: channelLink }]);
    await reply(lines.join("\n"), keyboard.length ? { reply_markup: { inline_keyboard: keyboard } } : {});
    return;
  }

  if (cmd === "refer" || cmd === "invite") {
    await sendReferralInfo(base44, settings, msg);
    return;
  }

  if (cmd === "info" || cmd === "about") {
    const files = await base44.asServiceRole.entities.FileIndex.count(countScope(settings));
    const lines = [
      "ℹ️ <b>Bot Info</b>",
      `🤖 Bot: ${settings.bot_username ? "@" + settings.bot_username : "—"}`,
      `📁 Indexed files: ${files}`,
      `🔗 Shared DB: ${settings.shared_index === false ? "OFF" : "ON"}`,
      `📢 Channels: ${(settings.channels || []).length}`,
      `⏱ Unlock timer: ${settings.unlock_seconds || 60}s`,
      `🗑 Auto-delete: ${settings.auto_delete_minutes || 30} min`,
      `🔍 Auto-filter: ${settings.filter_enabled === false ? "OFF" : "ON"}`,
      `💸 Shortener: ${settings.shortener_enabled ? "ON" : "OFF"}`,
    ];
    await reply(lines.join("\n"));
    return;
  }

  if (cmd === "imdb" || cmd === "movie") {
    await handleImdb(req, base44, settings, msg, args);
    return;
  }

  // Admin commands: sirf admins ke liye. Normal user ko koi jawab nahi — command exist hi nahi karti.
  if (!admin) return;

  switch (cmd) {
    case "stats": {
      const Ent = base44.asServiceRole.entities;
      const [files, users, searches, unlocks, delivered, banned, pending] = await Promise.all([
        Ent.FileIndex.count(countScope(settings)),
        Ent.BotUser.count({}),
        Ent.SearchStat.count({ settings_id: settings.id }),
        Ent.UnlockRequest.count({ settings_id: settings.id, unlocked: true }),
        Ent.UnlockRequest.count({ settings_id: settings.id, delivered: true }),
        Ent.BotUser.count({ banned: true }),
        Ent.PendingDelete.count({ done: false }),
      ]);
      await reply([
        "📊 <b>Bot Stats</b>",
        `📁 Files: ${files}`,
        `👥 Users: ${users} (ban: ${banned})`,
        `🔍 Searches: ${searches}`,
        `🔓 Unlocks: ${unlocks}`,
        `📥 Delivered: ${delivered}`,
        `🗑 Delete queue: ${pending}`,
      ].join("\n"));
      return;
    }
    case "users": {
      const page = await base44.asServiceRole.entities.BotUser.filter({}, { sort: "-last_seen", limit: 10 });
      const total = await base44.asServiceRole.entities.BotUser.count({});
      const lines = page.items.map((u, i) => {
        const name = u.first_name || "User";
        const uname = u.username ? `@${u.username}` : `\`${u.telegram_id}\``;
        return `${i + 1}. ${name} · ${uname}${u.banned ? " 🚫" : ""}`;
      });
      await reply(`👥 <b>Users (${total})</b>\n\n${lines.join("\n") || "Koi user nahi."}`);
      return;
    }
    case "chats": {
      const chans = settings.channels || [];
      const lines = chans.map((c, i) => `${i + 1}. ${c.title || c.id}${c.username ? ` · @${c.username}` : ""}\n     \`${c.id}\``);
      const files = await base44.asServiceRole.entities.FileIndex.count(countScope(settings));
      await reply(`📢 <b>Channels (${chans.length})</b>\n\n${lines.join("\n") || "Channel add karo — bot ko channel me admin banao."}\n\n📁 Indexed files: ${files}`);
      return;
    }
    case "index": {
      const res = await indexManual(base44, settings, msg);
      await reply(res.ok
        ? (res.already ? `ℹ️ Ye file pehle se index hai: <b>${res.name}</b>` : `✅ Index ho gayi: <b>${res.name}</b>`)
        : `⚠️ ${res.reason}`);
      if (res.ok || !res.already) await sendLog(settings, `📁 Manual index: <b>${res.name || "—"}</b>`);
      return;
    }
    case "link": {
      const source = msg.reply_to_message;
      if (!source) { await reply("Kisi post/file message pe reply karke /link bhejo."); return; }
      const link = postLink(source);
      if (!link) { await reply("⚠️ Is post ka public link nahi bana. Channel public username hona chahiye."); return; }
      const indexed = await indexManual(base44, settings, msg);
      await reply(`🔗 ${link}${indexed.ok ? "\n\n✅ File index ho gayi." : `\n\nℹ️ ${indexed.reason}`}`, {
        reply_markup: { inline_keyboard: [[{ text: "Open post", url: link }]] },
      });
      return;
    }
    case "broadcast": {
      const payload = msg.reply_to_message;
      const textToSend = args;
      if (!payload && !textToSend) {
        await reply("📣 Reply karke /broadcast bhejo, ya <code>/broadcast aapka message</code>.");
        return;
      }
      await reply("📣 Broadcast shuru — result thodi der me aayega.");
      waitUntil((async () => {
        let sent = 0;
        let failed = 0;
        const page = await base44.asServiceRole.entities.BotUser.filter({ banned: { $ne: true } }, { limit: 500 });
        for (const u of page.items) {
          try {
            if (payload) {
              await tgApi(token, "copyMessage", { chat_id: u.telegram_id, from_chat_id: chatId, message_id: payload.message_id });
            } else {
              await tgApi(token, "sendMessage", { chat_id: u.telegram_id, text: textToSend, parse_mode: "HTML", disable_web_page_preview: true });
            }
            sent++;
          } catch (e) {
            failed++;
          }
        }
        try {
          await tgApi(token, "sendMessage", { chat_id: chatId, text: `✅ Broadcast done — ${sent} sent, ${failed} fail.` });
        } catch (e) {}
        await sendLog(settings, `📣 Broadcast: ${sent} sent, ${failed} fail`);
      })());
      return;
    }
    case "ban":
    case "unban": {
      const isBan = cmd === "ban";
      const match = (args.match(/\d{3,}/) || [])[0];
      const targetId = match || (msg.reply_to_message && msg.reply_to_message.from ? String(msg.reply_to_message.from.id) : "");
      if (!targetId) { await reply("User ID do ya uske message pe reply karke command bhejo."); return; }
      if (String(targetId) === userId) { await reply("⚠️ Khud ko ban nahi kar sakte."); return; }
      const p = await base44.asServiceRole.entities.BotUser.filter({ telegram_id: String(targetId) }, { limit: 1 });
      if (p.items.length) {
        await base44.asServiceRole.entities.BotUser.update(p.items[0].id, {
          banned: isBan,
          banned_at: isBan ? new Date().toISOString() : "",
        });
      } else if (isBan) {
        await base44.asServiceRole.entities.BotUser.create({
          telegram_id: String(targetId), banned: true, banned_at: new Date().toISOString(),
        });
      } else {
        await reply("ℹ️ Ye user list me nahi mila.");
        return;
      }
      await reply(isBan ? `🚫 <code>${targetId}</code> ban ho gaya.` : `✅ <code>${targetId}</code> unban ho gaya.`);
      await sendLog(settings, `${isBan ? "🚫 Ban" : "✅ Unban"}: <code>${targetId}</code>`);
      return;
    }
    case "filter": {
      const value = args.toLowerCase();
      if (!["on", "off"].includes(value)) { await reply("Use: <code>/filter on</code> ya <code>/filter off</code>"); return; }
      const enabled = value === "on";
      await base44.asServiceRole.entities.BotSettings.update(settings.id, { filter_enabled: enabled });
      await reply(enabled ? "✅ Auto-filter ON" : "⏸ Auto-filter OFF — ab search replies band hain.");
      return;
    }
    default:
      await reply("❓ Command samajh nahi aaya. /help dekho.");
  }
}

async function sendWelcome(base44, settings, msg) {
  const L = botLang(settings);
  const rewards = Math.max(1, Math.min(50, Number(settings.referral_rewards) || 1));
  const text = settings.welcome_message
    ? settings.welcome_message.replace(/{{name}}/g, msg.from.first_name || "dost")
    : `👋 Welcome, ${msg.from.first_name}!\n\n${t(L, "welcome_body")}\n\n${t(L, "welcome_example")}\n\n${t(L, "welcome_help")}`;
  const refHint = settings.bot_username
    ? `\n\n${t(L, "refer_hint", { n: rewards })}`
    : "";
  await tgApi(settings.bot_token, "sendMessage", {
    chat_id: msg.chat.id,
    text: text + refHint,
    parse_mode: "HTML",
  });
}

async function handleImdb(req, base44, settings, msg, query) {
  const token = settings.bot_token;
  const chatId = msg.chat.id;
  const baseAppUrl = (req.headers.get("X-Base44-App-Url") || "https://telefilter.base44.app").replace(/\/$/, "");
  if (!query) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: "Use: <code>/imdb movie name</code>", parse_mode: "HTML" });
    return;
  }
  const key = process.env.TMDB_API_KEY || (await storedSecret(base44, 'TMDB_API_KEY'));
  if (!key) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: "⚠️ TMDB key set nahi hai." });
    return;
  }
  const res = await fetch(`https://api.themoviedb.org/3/search/multi?api_key=${key}&include_adult=false&query=${encodeURIComponent(query)}`);
  const data = await res.json();
  const item = (data.results || []).find((r) => r.media_type === "movie" || r.media_type === "tv");
  if (!item) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: `❌ "<i>${query.slice(0, 60).replace(/[<>&]/g, "")}</i>" nahi mila.`, parse_mode: "HTML" });
    return;
  }
  const title = item.title || item.name || query;
  const year = String(item.release_date || item.first_air_date || "").slice(0, 4);
  const rating = item.vote_average ? `⭐ ${Number(item.vote_average).toFixed(1)}/10` : "";
  const kind = item.media_type === "tv" ? "📺 Series" : "🎬 Movie";
  const overview = (item.overview || "Koi description nahi.").slice(0, 600);

  const type = item.media_type === "tv" ? "tv" : "movie";

  // Movie aur Direct Player — dono do-stage unlock se hi khulte hain
  const makeUnlock = async (directPlay) => {
    const token = crypto.randomUUID();
    await base44.asServiceRole.entities.UnlockRequest.create({
      token,
      target_type: "movie",
      target_label: title.slice(0, 120),
      movie_type: type,
      movie_id: String(item.id),
      direct_play: directPlay,
      settings_id: settings.id,
      telegram_user_id: String(msg.from.id),
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      stage: 0,
      unlocked: false,
      delivered: false,
    });
    return await shortenUrl(settings, `${baseAppUrl}/unlock?token=${token}`);
  };

  let watchUrl = `${baseAppUrl}/stream/${type}/${item.id}`;
  let directPlayUrl = watchUrl;
  try {
    watchUrl = await makeUnlock(false);
    directPlayUrl = await makeUnlock(true);
  } catch (e) {}

  const keyboard = {
    inline_keyboard: [
      [{ text: "🔓 Watch (2-step unlock)", url: watchUrl }],
      [{ text: "⚡ Direct Player (unlock)", url: directPlayUrl }],
    ],
  };

  const caption = `<b>${title}</b>${year ? ` (${year})` : ""}\n${kind}${rating ? " · " + rating : ""}\n\n${overview}\n\n▶️ Stream ke liye niche button dabao`;
  const poster = item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "";
  try {
    if (poster) {
      await tgApi(token, "sendPhoto", { chat_id: chatId, photo: poster, caption, parse_mode: "HTML", reply_markup: keyboard });
      return;
    }
  } catch (e) {}
  await tgApi(token, "sendMessage", {
    chat_id: chatId, text: caption, parse_mode: "HTML", disable_web_page_preview: true, reply_markup: keyboard,
  });
}

async function handleSearch(base44, settings, req, msg, query) {
  const token = settings.bot_token;
  const userId = String(msg.from.id);
  const L = botLang(settings);

  if (settings.filter_enabled === false) {
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: t(L, "search_off"),
    });
    return;
  }

  const join = await forceJoinCheck(settings, userId);
  if (join.enabled && !join.ok) {
    const prompt = forceJoinPrompt(join.missing, L);
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: prompt.text,
      reply_markup: { inline_keyboard: prompt.keyboard },
    });
    return;
  }

  const started = Date.now();
  const scope = searchScope(settings);
  const ranked = await searchIndex(base44, scope, query, 500);
  const results = orderResults(ranked).slice(0, MAX_STORE);
  const duration = Date.now() - started;

  await base44.asServiceRole.entities.SearchStat.create({
    settings_id: settings.id,
    query: query.slice(0, 200),
    file_name: results[0] ? results[0].file_name : "",
    found: results.length > 0,
    result_count: results.length,
    duration_ms: duration,
  });

  const safeQuery = query.slice(0, 60).replace(/[<>&]/g, "");
  const tbox = await searchTeraBox(base44, query, 5);
  const tboxRows = tbox.map((item) => [
    { text: `🎬 ${shortName(item.title).slice(0, 46)}`, url: `${appBaseUrl(req)}/terabox?url=${encodeURIComponent(item.link)}` },
  ]);

  if (!results.length) {
    if (tboxRows.length) {
      await tgApi(token, "sendMessage", {
        chat_id: msg.chat.id,
        text: t(L, "terabox_found", { q: safeQuery }),
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: { inline_keyboard: tboxRows },
      });
      return;
    }
    const hints = await closeMatches(base44, scope, query, 5);
    const tail = hints.length
      ? `\n\n${t(L, "suggestions")}\n${hints.map((n, i) => `${i + 1}. <b>${shortName(n)}</b>`).join("\n")}`
      : `\n\n${t(L, "type_tip")}`;
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: `${t(L, "no_results", { q: safeQuery })}${tail}`,
      parse_mode: "HTML",
    });
    return;
  }

  const code = Array.from(crypto.getRandomValues(new Uint8Array(4)))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  const stored = results.map((f) => ({
    file_index_id: f.id,
    file_name: f.file_name,
    chat_id: String(f.chat_id),
    message_id: f.message_id,
  }));
  await base44.asServiceRole.entities.SearchSession.create({
    code,
    query: query.slice(0, 120),
    settings_id: settings.id,
    telegram_user_id: userId,
    chat_id: String(msg.chat.id),
    results: stored,
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });

  const view = buildListing({ code, query: query.slice(0, 80), results: stored, lang: "all", page: 0, uiLang: L });

  await tgApi(token, "sendMessage", {
    chat_id: msg.chat.id,
    text: view.text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: [...view.keyboard, ...tboxRows] },
  });
}

async function handleCallback(base44, settings, req, cq) {
  const parts = String(cq.data || "").split(":");
  if (parts[0] === "d") {
    await handleDeleteCallback(base44, settings, cq, Number(parts[1]));
    return;
  }
  if (parts[0] === "v" || parts[0] === "f") {
    await handleView(base44, settings, cq, parts);
    return;
  }
  if (parts[0] === "jn") {
    await handleJoinCheck(base44, settings, cq);
    return;
  }
  await handlePick(base44, settings, req, cq);
}

async function handleJoinCheck(base44, settings, cq) {
  const token = settings.bot_token;
  const L = botLang(settings);
  const chatId = cq.message && cq.message.chat ? cq.message.chat.id : cq.from.id;
  const res = await forceJoinCheck(settings, String(cq.from.id));
  if (res.ok) {
    try {
      await tgApi(token, "answerCallbackQuery", {
        callback_query_id: cq.id,
        text: t(L, "join_ok_toast"),
      });
    } catch (e) {}
    try {
      if (cq.message) {
        await tgApi(token, "editMessageText", {
          chat_id: chatId,
          message_id: cq.message.message_id,
          text: t(L, "join_ok_msg"),
        });
      }
    } catch (e) {}
    return;
  }
  const names = res.missing.map((m) => m.title).join(", ");
  try {
    await tgApi(token, "answerCallbackQuery", {
      callback_query_id: cq.id,
      text: t(L, "join_fail", { names }),
      show_alert: true,
    });
  } catch (e) {}
}

async function handleDeleteCallback(base44, settings, cq, messageId) {
  const token = settings.bot_token;
  const chatId = cq.message && cq.message.chat ? cq.message.chat.id : cq.from.id;
  const L = botLang(settings);
  const answer = (text) => tgApi(token, "answerCallbackQuery", { callback_query_id: cq.id, text }).catch(() => {});
  if (!messageId) { await answer("Invalid request"); return; }
  const page = await base44.asServiceRole.entities.PendingDelete.filter(
    { chat_id: String(chatId), message_id: messageId },
    { limit: 1 }
  );
  const rec = page.items[0];
  if (!rec) { await answer(t(L, "deleted_before")); return; }
  try {
    await tgApi(token, "deleteMessage", { chat_id: chatId, message_id: messageId });
  } catch (e) {}
  await base44.asServiceRole.entities.PendingDelete.update(rec.id, {
    done: true, status: "deleted", last_error: "",
  });
  if (cq.message) {
    try {
      await tgApi(token, "editMessageReplyMarkup", { chat_id: chatId, message_id: cq.message.message_id });
    } catch (e) {}
  }
  await answer(t(L, "delete_ok"));
}

async function handlePick(base44, settings, req, cq) {
  const token = settings.bot_token;
  const chatId = cq.message && cq.message.chat ? cq.message.chat.id : cq.from.id;
  try { await tgApi(token, "answerCallbackQuery", { callback_query_id: cq.id }); } catch (e) {}

  const parts = String(cq.data || "").split(":");
  if (parts[0] !== "p" || parts.length < 4) return;
  const L = botLang(settings);
  const code = parts[1];
  const lang = parts[2] || "all";
  const idx = Number(parts[3]);

  const page = await base44.asServiceRole.entities.SearchSession.filter({ code }, { limit: 1 });
  const session = page.items[0];
  if (!session || new Date(session.expires_at) < new Date()) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: t(L, "old_list") });
    return;
  }
  if (String(cq.from.id) !== String(session.telegram_user_id)) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: t(L, "other_user") });
    return;
  }
  const item = byLanguage(session.results || [], lang)[idx];
  if (!item) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: t(L, "pick_missing") });
    return;
  }

  const join = await forceJoinCheck(settings, String(cq.from.id));
  if (join.enabled && !join.ok) {
    const prompt = forceJoinPrompt(join.missing, L);
    await tgApi(token, "sendMessage", {
      chat_id: chatId,
      text: prompt.text,
      reply_markup: { inline_keyboard: prompt.keyboard },
    });
    return;
  }

  const reward = await consumeReward(base44, String(cq.from.id));
  if (reward) {
    const left = await rewardLeft(base44, String(cq.from.id));
    const freeToken = crypto.randomUUID();
    await base44.asServiceRole.entities.UnlockRequest.create({
      token: freeToken,
      settings_id: settings.id,
      telegram_user_id: String(cq.from.id),
      file_index_id: item.file_index_id,
      chat_id: String(item.chat_id),
      message_id: Number(item.message_id),
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      unlocked: true,
      delivered: false,
      clicked_indexes: [],
    });
    const freeLink = settings.bot_username
      ? `https://t.me/${settings.bot_username}?start=getfile_${freeToken}`
      : "";
    await tgApi(token, "sendMessage", {
      chat_id: chatId,
      text: `${t(L, "reward_title")}\n\n🎬 <b>${item.file_name}</b>\n\n${t(L, "reward_left", { n: left })}`,
      parse_mode: "HTML",
      ...(freeLink ? { reply_markup: { inline_keyboard: [[{ text: t(L, "free_btn"), url: freeLink }]] } } : {}),
    });
    return;
  }

  const unlockToken = crypto.randomUUID();
  await base44.asServiceRole.entities.UnlockRequest.create({
    token: unlockToken,
    settings_id: settings.id,
    telegram_user_id: String(cq.from.id),
    file_index_id: item.file_index_id,
    chat_id: String(item.chat_id),
    message_id: Number(item.message_id),
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    unlocked: false,
    delivered: false,
  });

  const appUrl = req.headers.get("X-Base44-App-Url") || "";
  const rawUrl = appUrl ? `${appUrl}/unlock?token=${unlockToken}` : `/unlock?token=${unlockToken}`;
  const unlockUrl = await shortenUrl(settings, rawUrl);
  await tgApi(token, "sendMessage", {
    chat_id: chatId,
    text: t(L, "unlock_prompt", { name: item.file_name }),
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: t(L, "unlock_btn"), url: unlockUrl }]] },
  });
}

async function handleView(base44, settings, cq, parts) {
  const token = settings.bot_token;
  const L = botLang(settings);
  const chatId = cq.message && cq.message.chat ? cq.message.chat.id : cq.from.id;
  const messageId = cq.message ? cq.message.message_id : null;
  try { await tgApi(token, "answerCallbackQuery", { callback_query_id: cq.id }); } catch (e) {}

  const code = parts[1];
  const lang = parts[2] || "all";
  const page = parts[0] === "v" ? Number(parts[3]) || 0 : 0;

  const pageRec = await base44.asServiceRole.entities.SearchSession.filter({ code }, { limit: 1 });
  const session = pageRec.items[0];
  if (!session || new Date(session.expires_at) < new Date()) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: t(L, "old_list") });
    return;
  }
  if (String(cq.from.id) !== String(session.telegram_user_id)) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: t(L, "other_user") });
    return;
  }

  const view = buildListing({
    code,
    query: session.query || "Search results",
    results: session.results || [],
    lang,
    page,
    uiLang: L,
  });
  const payload = {
    chat_id: chatId,
    text: view.text,
    parse_mode: "HTML",
    disable_web_page_preview: true,
    reply_markup: { inline_keyboard: view.keyboard },
  };
  if (!messageId) {
    await tgApi(token, "sendMessage", payload);
    return;
  }
  try {
    await tgApi(token, "editMessageText", { ...payload, message_id: messageId });
  } catch (e) {}
}

async function consumeReward(base44, telegramId) {
  const page = await base44.asServiceRole.entities.BotUser.filter({ telegram_id: String(telegramId) }, { limit: 1 });
  const user = page.items[0];
  const credits = Number(user && user.reward_credits) || 0;
  if (!user || credits <= 0) return false;
  await base44.asServiceRole.entities.BotUser.update(user.id, { reward_credits: credits - 1 });
  return true;
}

async function rewardLeft(base44, telegramId) {
  const page = await base44.asServiceRole.entities.BotUser.filter({ telegram_id: String(telegramId) }, { limit: 1 });
  const user = page.items[0];
  return Math.max(0, Number(user && user.reward_credits) || 0);
}

async function sendReferralInfo(base44, settings, msg) {
  const L = botLang(settings);
  const userId = String(msg.from.id);
  const rewards = Math.max(1, Math.min(50, Number(settings.referral_rewards) || 1));
  const page = await base44.asServiceRole.entities.BotUser.filter({ telegram_id: userId }, { limit: 1 });
  const me = page.items[0];
  const credits = Number(me && me.reward_credits) || 0;
  const count = Number(me && me.referrals_count) || 0;
  const link = settings.bot_username ? `https://t.me/${settings.bot_username}?start=ref_${userId}` : "";

  const lines = [
    t(L, "ref_header"),
    t(L, "ref_success", { n: count }),
    t(L, "ref_available", { n: credits }),
    "",
    t(L, "ref_body", { n: rewards }),
  ];
  if (link) {
    lines.push("", t(L, "ref_link"), `<code>${link}</code>`);
  } else {
    lines.push("", t(L, "ref_need_username"));
  }

  const keyboard = link
    ? [[{ text: t(L, "ref_share"), url: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(t(L, "ref_share_text"))}` }]]
    : [];

  await tgApi(settings.bot_token, "sendMessage", {
    chat_id: msg.chat.id,
    text: lines.join("\n"),
    parse_mode: "HTML",
    disable_web_page_preview: true,
    ...(keyboard.length ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
}

async function handleReferral(base44, settings, msg, referrerId) {
  const userId = String(msg.from.id);
  const ref = String(referrerId || "").replace(/[^0-9]/g, "");
  if (!ref || ref === userId) {
    await sendWelcome(base44, settings, msg);
    return;
  }

  const Ent = base44.asServiceRole.entities;
  const mePage = await Ent.BotUser.filter({ telegram_id: userId }, { limit: 1 });
  const me = mePage.items[0];
  if (!me || me.referred_by) {
    await sendWelcome(base44, settings, msg);
    return;
  }

  const dup = await Ent.Referral.filter({ settings_id: settings.id, referred_id: userId }, { limit: 1 });
  const refPage = await Ent.BotUser.filter({ telegram_id: ref }, { limit: 1 });
  const referrer = refPage.items[0];
  if (dup.items.length || !referrer || referrer.banned) {
    await sendWelcome(base44, settings, msg);
    return;
  }

  await Ent.Referral.create({
    settings_id: settings.id,
    referrer_id: ref,
    referred_id: userId,
    status: "completed",
    reward_used: false,
    completed_at: new Date().toISOString(),
    reward_file: "",
  });
  const L = botLang(settings);
  const rewards = Math.max(1, Math.min(50, Number(settings.referral_rewards) || 1));
  await Ent.BotUser.update(me.id, { referred_by: ref });
  await Ent.BotUser.update(referrer.id, {
    reward_credits: (Number(referrer.reward_credits) || 0) + rewards,
    referrals_count: (Number(referrer.referrals_count) || 0) + 1,
  });

  try {
    await tgApi(settings.bot_token, "sendMessage", {
      chat_id: referrer.telegram_id,
      text: t(L, "ref_done", { n: rewards }),
      parse_mode: "HTML",
      ...(settings.bot_username
        ? { reply_markup: { inline_keyboard: [[{ text: t(L, "ref_open_bot"), url: `https://t.me/${settings.bot_username}` }]] } }
        : {}),
    });
  } catch (e) {}

  await sendWelcome(base44, settings, msg);
}

async function indexChannelPost(base44, settings, post) {
  const media = post.document || post.video || post.audio || post.animation || post.video_note;
  const name = media && media.file_name;
  if (!name) return;
  const known = (settings.channels || []).some((c) => c && String(c.id) === String(post.chat.id));
  if (!known) await upsertChannel(base44, settings, post.chat);
  const dup = await base44.asServiceRole.entities.FileIndex.filter(
    { settings_id: settings.id, chat_id: String(post.chat.id), message_id: post.message_id },
    { limit: 1 }
  );
  if (dup.items.length) {
    await base44.asServiceRole.entities.FileIndex.update(dup.items[0].id, { file_id: media.file_id || '', file_size: Number(media.file_size) || 0 });
    return;
  }
  const { normalizedName, keywords } = normalizeFileName(name);
  await base44.asServiceRole.entities.FileIndex.create({
    settings_id: settings.id,
    file_name: name,
    normalized_name: normalizedName,
    keywords,
    chat_id: String(post.chat.id),
    message_id: post.message_id,
    media_type: media.mime_type || (post.video ? "video" : "document"),
    file_id: media.file_id || '',
    file_size: Number(media.file_size) || 0,
    source: "auto",
  });
  await sendLog(settings, `📁 New file indexed\n<b>${shortName(name)}</b>\n${post.chat.title || post.chat.id}`);
}

function postLink(source) {
  const chat = source.forward_from_chat || source.chat;
  const mid = source.forward_from_message_id || source.message_id;
  const username = String(chat.username || "").replace(/^@/, "");
  if (username) return `https://t.me/${username}/${mid}`;
  const id = String(chat.id || "").replace(/^-100/, "");
  return id && mid ? `https://t.me/c/${id}/${mid}` : "";
}

async function indexManual(base44, settings, msg) {
  const source = msg.reply_to_message;
  if (!source) return { ok: false, reason: "Kisi file message pe reply karke /index bhejo." };
  const media = source.document || source.video || source.audio || source.animation || source.video_note;
  const name = media && media.file_name;
  if (!name) return { ok: false, reason: "Reply kiya message file nahi hai (document/video nahi mila)." };
  const chatId = source.forward_from_chat ? String(source.forward_from_chat.id) : String(source.chat.id);
  const messageId = source.forward_from_message_id || source.message_id;
  const dup = await base44.asServiceRole.entities.FileIndex.filter(
    { settings_id: settings.id, chat_id: chatId, message_id: messageId },
    { limit: 1 }
  );
  if (dup.items.length) {
    await base44.asServiceRole.entities.FileIndex.update(dup.items[0].id, { file_id: media.file_id || '', file_size: Number(media.file_size) || 0 });
    return { ok: true, already: true, name };
  }
  const { normalizedName, keywords } = normalizeFileName(name);
  await base44.asServiceRole.entities.FileIndex.create({
    settings_id: settings.id,
    file_name: name,
    normalized_name: normalizedName,
    keywords,
    chat_id: chatId,
    message_id: messageId,
    media_type: media.mime_type || (source.video ? "video" : "document"),
    file_id: media.file_id || '',
    file_size: Number(media.file_size) || 0,
    source: "manual",
  });
  return { ok: true, name };
}

async function handleGetFile(base44, settings, req, msg, unlockToken) {
  const token = settings.bot_token;
  const L = botLang(settings);
  const userId = String(msg.from.id);
  const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token: unlockToken }, { limit: 1 });
  const ur = page.items[0];
  if (!ur) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: t(L, "invalid_link") });
    return;
  }
  if (String(ur.telegram_user_id || "") !== userId) {
    // Website se bana link ("web:...", khali ya koi non-Telegram id) pehli baar kholne wale user ka ho jata hai
    const owner = String(ur.telegram_user_id || "");
    if (!/^\d+$/.test(owner)) {
      await base44.asServiceRole.entities.UnlockRequest.update(ur.id, { telegram_user_id: userId });
      ur.telegram_user_id = userId;
    } else {
      await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: t(L, "wrong_user_link") });
      return;
    }
  }
  if (ur.delivered) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: t(L, "already_delivered") });
    return;
  }
  if (new Date(ur.expires_at) < new Date()) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: t(L, "link_expired") });
    return;
  }
  if (!ur.unlocked) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: t(L, "not_unlocked") });
    return;
  }

  const join = await forceJoinCheck(settings, userId);
  if (join.enabled && !join.ok) {
    const prompt = forceJoinPrompt(join.missing, L);
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: prompt.text,
      reply_markup: { inline_keyboard: prompt.keyboard },
    });
    return;
  }

  const mins = settings.auto_delete_minutes || 30;
  let statusMsg = null;
  try {
    statusMsg = await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: t(L, "file_sending"),
    });
  } catch (e) {}

  waitUntil((async () => {
    let sent;
    try {
      sent = await tgApi(token, "copyMessage", { chat_id: msg.chat.id, from_chat_id: ur.chat_id, message_id: ur.message_id });
    } catch (e) {
      const bridge = await bridgeFallback(base44, settings, ur, req, e && e.message);
      if (bridge) {
        try {
          await tgApi(token, "editMessageText", {
            chat_id: msg.chat.id,
            message_id: statusMsg ? statusMsg.message_id : undefined,
            text: t(L, "file_via_bridge"),
            reply_markup: {
              inline_keyboard: [[
                { text: "▶️ Stream", url: bridge.watch_url },
                { text: "⬇️ Download", url: bridge.download_url },
              ]],
            },
          });
        } catch (e2) {}
        await base44.asServiceRole.entities.UnlockRequest.update(ur.id, {
          delivered: true,
          delivered_at: new Date().toISOString(),
        });
        return;
      }
      try {
        await tgApi(token, "editMessageText", {
          chat_id: msg.chat.id,
          message_id: statusMsg ? statusMsg.message_id : undefined,
          text: /not enough rights|have no rights|chat not found|CHAT_WRITE_FORBIDDEN|Forbidden/i.test(String(e && e.message))
            ? t(L, "file_no_access")
            : t(L, "file_failed"),
        });
      } catch (e2) {}
      return;
    }
    await base44.asServiceRole.entities.UnlockRequest.update(ur.id, {
      delivered: true,
      delivered_at: new Date().toISOString(),
    });
    if (mins > 0) {
      await base44.asServiceRole.entities.PendingDelete.create({
        chat_id: String(msg.chat.id),
        message_id: Number(sent.message_id),
        delete_at: new Date(Date.now() + mins * 60 * 1000).toISOString(),
        settings_id: settings.id,
        done: false,
        status: "pending",
        attempts: 0,
        last_error: "",
      });
    }

    // Site par stream + direct download ke link (bridge configured ho to chalenge)
    const rows = [];
    try {
      if (ur.file_index_id) {
        const file = await base44.asServiceRole.entities.FileIndex.get(ur.file_index_id).catch(() => null);
        if (file) {
          const link = await createStreamLink(base44, settings, file);
          const urls = streamUrls(appBaseUrl(req), link.token);
          rows.push([
            { text: "▶️ Stream", url: urls.watch_url },
            { text: "⬇️ Download", url: urls.download_url },
          ]);
        }
      }
    } catch (e) {}

    const botLink = settings.bot_username ? `https://t.me/${settings.bot_username}` : "";
    const buttons = [];
    if (botLink) {
      buttons.push({ text: "🔗 Share", url: `https://t.me/share/url?url=${encodeURIComponent(botLink)}&text=${encodeURIComponent("Yahan se movies aur files milti hain")}` });
    }
    buttons.push({ text: "🗑 Delete", callback_data: `d:${sent.message_id}` });
    rows.push(buttons);

    try {
      const text = mins > 0 ? t(L, "file_sent_delete", { m: mins }) : t(L, "file_sent");
      if (statusMsg) {
        await tgApi(token, "editMessageText", {
          chat_id: msg.chat.id,
          message_id: statusMsg.message_id,
          text,
          reply_markup: { inline_keyboard: rows },
        });
      } else {
        await tgApi(token, "sendMessage", {
          chat_id: msg.chat.id,
          text,
          reply_markup: { inline_keyboard: rows },
        });
      }
    } catch (e) {}
    await sendLog(settings, `📥 File delivered → user <code>${userId}</code> (chat ${ur.chat_id}, msg ${ur.message_id}, delete in ${mins}m)`);
  })());
}