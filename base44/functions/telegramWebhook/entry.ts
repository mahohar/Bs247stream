import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import {
  getSettings, tgApi, normalizeFileName, upsertChannel, removeChannel,
  variantInfo, shortName, isBotAdmin, sendLog, shortenUrl,
} from '../../shared/telegram.ts';
import { searchIndex, closeMatches } from '../../shared/search.ts';

const MAX_RESULTS = 8;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const update = await req.json();
    let publicId = "";
    try { publicId = new URL(req.url).searchParams.get("bot") || ""; } catch (e) {}
    const settings = await getSettings(base44, publicId);
    if (!settings || !settings.bot_token) return Response.json({ ok: true });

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
          text: "🚫 Aapko is bot se ban kiya gaya hai. Support se contact karo.",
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
  return (isAdmin ? [...common, ...admin] : [...common, "", "Admin commands ke liye Admin > Settings me apni ID add karo."]).join("\n");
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
    if (args.startsWith("getfile_")) await handleGetFile(base44, settings, msg, args.slice(8));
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

  if (cmd === "info" || cmd === "about") {
    const files = await base44.asServiceRole.entities.FileIndex.count({ settings_id: settings.id });
    const lines = [
      "ℹ️ <b>Bot Info</b>",
      `🤖 Bot: ${settings.bot_username ? "@" + settings.bot_username : "—"}`,
      `📁 Indexed files: ${files}`,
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
    await handleImdb(req, settings, msg, args);
    return;
  }

  if (!admin) {
    await reply("⛔ Ye command sirf bot admins ke liye hai.\n\nApni ID dekhne ke liye /id bhejo, phir Admin > Settings me admins list me add karo.");
    return;
  }

  switch (cmd) {
    case "stats": {
      const Ent = base44.asServiceRole.entities;
      const [files, users, searches, unlocks, delivered, banned, pending] = await Promise.all([
        Ent.FileIndex.count({ settings_id: settings.id }),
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
      const files = await base44.asServiceRole.entities.FileIndex.count({ settings_id: settings.id });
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
  const text = settings.welcome_message
    ? settings.welcome_message.replace(/{{name}}/g, msg.from.first_name || "dost")
    : `👋 Welcome, ${msg.from.first_name}!\n\n🔍 Kisi bhi file ka naam yahan likho — main channel se dhundh ke aapko unlock link bhej dunga.\n\nExample: <i>Avengers Endgame</i>\n\n/help se saare commands dekho.`;
  await tgApi(settings.bot_token, "sendMessage", {
    chat_id: msg.chat.id,
    text,
    parse_mode: "HTML",
  });
}

async function handleImdb(req, settings, msg, query) {
  const token = settings.bot_token;
  const chatId = msg.chat.id;
  const baseAppUrl = (req.headers.get("X-Base44-App-Url") || "https://telefilter.base44.app").replace(/\/$/, "");
  if (!query) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: "Use: <code>/imdb movie name</code>", parse_mode: "HTML" });
    return;
  }
  const key = process.env.TMDB_API_KEY;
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
  const streamUrl = `${baseAppUrl}/stream/${type}/${item.id}`;
  const directUrl = type === "tv"
    ? `https://vaplayer.ru/embed/tv?tmdb=${item.id}&season=1&episode=1`
    : `https://vaplayer.ru/embed/movie?tmdb=${item.id}`;
  const keyboard = { inline_keyboard: [[{ text: "▶️ Stream Now", url: streamUrl }], [{ text: "⚡ Direct Player", url: directUrl }]] };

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

  if (settings.filter_enabled === false) {
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: "⏸️ Auto-filter abhi off hai. Thodi der baad try karo.",
    });
    return;
  }

  if (settings.join_check_required && settings.channel_id) {
    let isMember = true;
    try {
      const m = await tgApi(token, "getChatMember", { chat_id: settings.channel_id, user_id: Number(userId) });
      isMember = ["member", "administrator", "creator", "restricted"].includes(m.status);
    } catch (e) {
      isMember = true;
    }
    if (!isMember) {
      const joinUrl = settings.channel_username ? `https://t.me/${settings.channel_username}` : null;
      await tgApi(token, "sendMessage", {
        chat_id: msg.chat.id,
        text: "🔒 File lene ke liye pehle humara channel join karo, phir wapas search karo!",
        ...(joinUrl ? { reply_markup: { inline_keyboard: [[{ text: "📢 Join Channel", url: joinUrl }]] } } : {}),
      });
      return;
    }
  }

  const started = Date.now();
  const results = (await searchIndex(base44, settings.id, query, 60)).slice(0, MAX_RESULTS);
  const duration = Date.now() - started;

  await base44.asServiceRole.entities.SearchStat.create({
    settings_id: settings.id,
    query: query.slice(0, 200),
    file_name: results[0] ? results[0].file_name : "",
    found: results.length > 0,
    result_count: results.length,
    duration_ms: duration,
  });

  if (!results.length) {
    const safeQuery = query.slice(0, 60).replace(/[<>&]/g, "");
    const hints = await closeMatches(base44, settings.id, query, 5);
    const tail = hints.length
      ? `\n\n🔍 Shayad yeh chahiye:\n${hints.map((n, i) => `${i + 1}. <b>${shortName(n)}</b>`).join("\n")}`
      : "\n\nTip: extension hata ke sirf naam likho — jaise <i>pathaan</i> ya <i>pathaan 2023</i>.";
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: `❌ "<i>${safeQuery}</i>" nahi mili.${tail}`,
      parse_mode: "HTML",
    });
    return;
  }

  const code = Array.from(crypto.getRandomValues(new Uint8Array(4)))
    .map((b) => b.toString(16).padStart(2, "0")).join("");
  await base44.asServiceRole.entities.SearchSession.create({
    code,
    settings_id: settings.id,
    telegram_user_id: userId,
    chat_id: String(msg.chat.id),
    results: results.map((f) => ({
      file_index_id: f.id,
      file_name: f.file_name,
      chat_id: String(f.chat_id),
      message_id: f.message_id,
    })),
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  });

  const list = results
    .map((f, i) => `${i + 1}. <b>${shortName(f.file_name)}</b>\n     ${variantInfo(f.file_name)}`)
    .join("\n\n");
  const keyboard = results.map((f, i) => [{
    text: `${i + 1} · ${variantInfo(f.file_name)}`,
    callback_data: `p:${code}:${i}`,
  }]);

  await tgApi(token, "sendMessage", {
    chat_id: msg.chat.id,
    text: `✅ ${results.length} file${results.length > 1 ? "s" : ""} mili — niche se apni quality/language choose karo:\n\n${list}`,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: keyboard },
  });
}

async function handleCallback(base44, settings, req, cq) {
  const parts = String(cq.data || "").split(":");
  if (parts[0] === "d") {
    await handleDeleteCallback(base44, settings, cq, Number(parts[1]));
    return;
  }
  await handlePick(base44, settings, req, cq);
}

async function handleDeleteCallback(base44, settings, cq, messageId) {
  const token = settings.bot_token;
  const chatId = cq.message && cq.message.chat ? cq.message.chat.id : cq.from.id;
  const answer = (text) => tgApi(token, "answerCallbackQuery", { callback_query_id: cq.id, text }).catch(() => {});
  if (!messageId) { await answer("Invalid request"); return; }
  const page = await base44.asServiceRole.entities.PendingDelete.filter(
    { chat_id: String(chatId), message_id: messageId },
    { limit: 1 }
  );
  const rec = page.items[0];
  if (!rec) { await answer("File pehle hi delete ho chuki hai."); return; }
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
  await answer("🗑 File delete ho gayi.");
}

async function handlePick(base44, settings, req, cq) {
  const token = settings.bot_token;
  const chatId = cq.message && cq.message.chat ? cq.message.chat.id : cq.from.id;
  try { await tgApi(token, "answerCallbackQuery", { callback_query_id: cq.id }); } catch (e) {}

  const parts = String(cq.data || "").split(":");
  if (parts[0] !== "p" || parts.length < 3) return;
  const code = parts[1];
  const idx = Number(parts[2]);

  const page = await base44.asServiceRole.entities.SearchSession.filter({ code }, { limit: 1 });
  const session = page.items[0];
  if (!session || new Date(session.expires_at) < new Date()) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: "⌛ Ye list purani ho gayi — dobara search karo." });
    return;
  }
  if (String(cq.from.id) !== String(session.telegram_user_id)) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: "⚠️ Ye search kisi aur user ka hai — aap apna search karo." });
    return;
  }
  const item = (session.results || [])[idx];
  if (!item) {
    await tgApi(token, "sendMessage", { chat_id: chatId, text: "⚠️ Result nahi mila — dobara search karo." });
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
    text: `🎬 <b>${item.file_name}</b>\n\n🔓 Unlock karo: niche button dabao, sponsor links click karke timer complete karo. Phir bot file bhej dega.`,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: "🔓 Unlock File", url: unlockUrl }]] },
  });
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
  if (dup.items.length) return;
  const { normalizedName, keywords } = normalizeFileName(name);
  await base44.asServiceRole.entities.FileIndex.create({
    settings_id: settings.id,
    file_name: name,
    normalized_name: normalizedName,
    keywords,
    chat_id: String(post.chat.id),
    message_id: post.message_id,
    media_type: media.mime_type || (post.video ? "video" : "document"),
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
  if (dup.items.length) return { ok: false, already: true, name, reason: "Ye file pehle se index hai." };
  const { normalizedName, keywords } = normalizeFileName(name);
  await base44.asServiceRole.entities.FileIndex.create({
    settings_id: settings.id,
    file_name: name,
    normalized_name: normalizedName,
    keywords,
    chat_id: chatId,
    message_id: messageId,
    media_type: media.mime_type || (source.video ? "video" : "document"),
    source: "manual",
  });
  return { ok: true, name };
}

async function handleGetFile(base44, settings, msg, unlockToken) {
  const token = settings.bot_token;
  const userId = String(msg.from.id);
  const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token: unlockToken }, { limit: 1 });
  const ur = page.items[0];
  if (!ur) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: "⚠️ Invalid link. Bot me file ka naam search karo." });
    return;
  }
  if (ur.telegram_user_id !== userId) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: "⚠️ Ye unlock link kisi aur user ka hai. Aap apni file search karo." });
    return;
  }
  if (ur.delivered) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: "ℹ️ Ye file already deliver ho chuki hai. Nayi file ke liye phir se search karo." });
    return;
  }
  if (new Date(ur.expires_at) < new Date()) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: "⌛ Ye link expire ho gaya hai. Phir se search karo." });
    return;
  }
  if (!ur.unlocked) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: "🔒 File abhi unlocked nahi hai. Pehle unlock page complete karo." });
    return;
  }

  const mins = settings.auto_delete_minutes || 30;
  let statusMsg = null;
  try {
    statusMsg = await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: "⏳ Ruko, file bhej raha hoon...",
    });
  } catch (e) {}

  waitUntil((async () => {
    let sent;
    try {
      sent = await tgApi(token, "copyMessage", { chat_id: msg.chat.id, from_chat_id: ur.chat_id, message_id: ur.message_id });
    } catch (e) {
      try {
        await tgApi(token, "editMessageText", {
          chat_id: msg.chat.id,
          message_id: statusMsg ? statusMsg.message_id : undefined,
          text: "❌ File bhej nahi paya — shayad file channel se delete ho gayi ho. Nayi file search karo.",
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

    const botLink = settings.bot_username ? `https://t.me/${settings.bot_username}` : "";
    const buttons = [];
    if (botLink) {
      buttons.push({ text: "🔗 Share", url: `https://t.me/share/url?url=${encodeURIComponent(botLink)}&text=${encodeURIComponent("Yahan se movies aur files milti hain")}` });
    }
    buttons.push({ text: "🗑 Delete", callback_data: `d:${sent.message_id}` });

    try {
      const text = mins > 0
        ? `📥 File aapki!\n\n⚠️ Ye file ${mins} minute baad auto-delete ho jayegi. Time pe save kar lo.`
        : "📥 File aapki!";
      if (statusMsg) {
        await tgApi(token, "editMessageText", {
          chat_id: msg.chat.id,
          message_id: statusMsg.message_id,
          text,
          reply_markup: { inline_keyboard: [buttons] },
        });
      } else {
        await tgApi(token, "sendMessage", {
          chat_id: msg.chat.id,
          text,
          reply_markup: { inline_keyboard: [buttons] },
        });
      }
    } catch (e) {}
    await sendLog(settings, `📥 File delivered → user <code>${userId}</code> (chat ${ur.chat_id}, msg ${ur.message_id}, delete in ${mins}m)`);
  })());
}