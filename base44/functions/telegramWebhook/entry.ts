import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { getSettings, tgApi, normalizeFileName, upsertChannel, removeChannel, variantInfo, shortName } from '../../shared/telegram.ts';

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
      await handlePick(base44, settings, req, update.callback_query);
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
    if (!msg) return Response.json({ ok: true });

    const from = msg.from;
    if (from && !from.is_bot) {
      await upsertBotUser(base44, from);
    }

    const text = msg.text || "";
    if (text.startsWith("/start")) {
      const param = text.split(" ")[1] || "";
      if (param.startsWith("getfile_")) {
        await handleGetFile(base44, settings, msg, param.slice(8));
      } else {
        await sendWelcome(base44, settings, msg);
      }
      return Response.json({ ok: true });
    }
    if (text && !text.startsWith("/")) {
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
    await base44.asServiceRole.entities.BotUser.update(page.items[0].id, data);
  } else {
    await base44.asServiceRole.entities.BotUser.create({ telegram_id: tid, ...data });
  }
}

async function sendWelcome(base44, settings, msg) {
  const text = settings.welcome_message
    ? settings.welcome_message.replace(/{{name}}/g, msg.from.first_name || "dost")
    : `👋 Welcome, ${msg.from.first_name}!\n\n🔍 Kisi bhi file ka naam yahan likho — main channel se dhundh ke aapko unlock link bhej dunga.\n\nExample: <i>Avengers Endgame</i>`;
  await tgApi(settings.bot_token, "sendMessage", {
    chat_id: msg.chat.id,
    text,
    parse_mode: "HTML",
  });
}

function scoreOf(r, tokens) {
  const set = new Set(r.keywords || String(r.file_name || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" "));
  let s = 0;
  for (const t of tokens) if (set.has(t)) s++;
  return s;
}

async function handleSearch(base44, settings, req, msg, query) {
  const token = settings.bot_token;
  const userId = String(msg.from.id);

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

  const { keywords } = normalizeFileName(query);
  const tokens = keywords.length ? keywords : [query.toLowerCase().trim()];
  const settingsFilter = settings.id ? { settings_id: settings.id } : {};

  let raw = [];
  try {
    const page = await base44.asServiceRole.entities.FileIndex.filter(
      { ...settingsFilter, keywords: { $in: tokens } },
      { limit: 40 }
    );
    raw = page.items;
  } catch (e) { raw = []; }

  if (raw.length < 3) {
    try {
      const page = await base44.asServiceRole.entities.FileIndex.filter(
        { ...settingsFilter, normalized_name: { $regex: tokens[0], $options: "i" } },
        { limit: 40 }
      );
      raw = raw.concat(page.items);
    } catch (e) {}
  }

  const seen = new Set();
  const minScore = Math.max(1, Math.ceil(tokens.length * 0.6));
  const results = raw
    .filter((r) => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return scoreOf(r, tokens) >= minScore;
    })
    .map((r) => ({ ...r, score: scoreOf(r, tokens) }))
    .sort((a, b) => b.score - a.score || String(a.file_name).localeCompare(String(b.file_name)))
    .slice(0, MAX_RESULTS);

  await base44.asServiceRole.entities.SearchStat.create({
    query: query.slice(0, 200),
    file_name: results[0] ? results[0].file_name : "",
    found: results.length > 0,
  });

  if (!results.length) {
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: "❌ File nahi mili.\n\nTip: extension hata ke sirf naam likho — jaise <i>pathaan</i> ya <i>pathaan 2023</i>.",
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
  const unlockUrl = appUrl ? `${appUrl}/unlock?token=${unlockToken}` : `/unlock?token=${unlockToken}`;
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
    await base44.asServiceRole.entities.PendingDelete.create({
      chat_id: String(msg.chat.id),
      message_id: Number(sent.message_id),
      delete_at: new Date(Date.now() + mins * 60 * 1000).toISOString(),
      settings_id: settings.id,
      done: false,
    });
    try {
      const text = `📥 File aapki!\n\n⚠️ Ye file ${mins} minute baad auto-delete ho jayegi. Time pe save kar lo.`;
      if (statusMsg) {
        await tgApi(token, "editMessageText", { chat_id: msg.chat.id, message_id: statusMsg.message_id, text });
      } else {
        await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text });
      }
    } catch (e) {}
  })());
}