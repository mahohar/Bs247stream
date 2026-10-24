import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { getSettings, tgApi, normalizeFileName, upsertChannel, removeChannel } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const update = await req.json();
    const settings = await getSettings(base44);
    if (!settings || !settings.bot_token) return Response.json({ ok: true });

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
          await upsertChannel(base44, mc.chat);
        } else if (["left", "kicked"].includes(status)) {
          await removeChannel(base44, mc.chat.id);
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

async function handleSearch(base44, settings, req, msg, query) {
  const token = settings.bot_token;
  const userId = String(msg.from.id);

  if (settings.join_check_required && settings.channel_id) {
    let isMember = true;
    try {
      const m = await tgApi(token, "getChatMember", { chat_id: settings.channel_id, user_id: Number(userId) });
      isMember = ["member", "administrator", "creator", "restricted"].includes(m.status);
    } catch (e) {
      isMember = true; // bot not admin in channel yet — skip check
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
  let results = [];
  try {
    const page = await base44.asServiceRole.entities.FileIndex.filter({ keywords: { $in: tokens } }, { limit: 10 });
    results = page.items;
  } catch (e) { results = []; }
  if (!results.length) {
    try {
      const page = await base44.asServiceRole.entities.FileIndex.filter(
        { normalized_name: { $regex: tokens[0], $options: "i" } },
        { limit: 10 }
      );
      results = page.items;
    } catch (e) {}
  }

  const qTokens = new Set(tokens);
  const overlapScore = (r) => {
    const set = new Set(r.keywords || String(r.file_name || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" "));
    let s = 0;
    for (const t of qTokens) if (set.has(t)) s++;
    return s;
  };
  results.sort((a, b) => overlapScore(b) - overlapScore(a));
  const best = results[0] || null;

  await base44.asServiceRole.entities.SearchStat.create({
    query: query.slice(0, 200),
    file_name: best ? best.file_name : "",
    found: !!best,
  });

  if (!best) {
    await tgApi(token, "sendMessage", {
      chat_id: msg.chat.id,
      text: "❌ File nahi mili.\n\nTip: extension hata ke sirf naam likho — jaise <i>pathaan</i> ya <i>pathaan 2023</i>.",
      parse_mode: "HTML",
    });
    return;
  }

  const appUrl = req.headers.get("X-Base44-App-Url") || "";
  const unlockToken = crypto.randomUUID();
  await base44.asServiceRole.entities.UnlockRequest.create({
    token: unlockToken,
    telegram_user_id: userId,
    file_index_id: best.id,
    chat_id: String(best.chat_id),
    message_id: best.message_id,
    expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    unlocked: false,
    delivered: false,
  });
  const unlockUrl = appUrl
    ? `${appUrl}/unlock?token=${unlockToken}`
    : `/unlock?token=${unlockToken}`;
  await tgApi(token, "sendMessage", {
    chat_id: msg.chat.id,
    text: `✅ File mili!\n\n🎬 <b>${best.file_name}</b>\n\n🔓 File unlock karo: niche button dabao, page par sponsor links click karke timer complete karo. Phir bot se file aapke paas aayegi.`,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: "🔓 Unlock File", url: unlockUrl }]] },
  });
}

async function indexChannelPost(base44, settings, post) {
  const media = post.document || post.video || post.audio || post.animation || post.video_note;
  const name = media && media.file_name;
  if (!name) return;
  const known = (settings.channels || []).some((c) => c && String(c.id) === String(post.chat.id));
  if (!known) await upsertChannel(base44, post.chat);
  const dup = await base44.asServiceRole.entities.FileIndex.filter(
    { chat_id: String(post.chat.id), message_id: post.message_id },
    { limit: 1 }
  );
  if (dup.items.length) return;
  const { normalizedName, keywords } = normalizeFileName(name);
  await base44.asServiceRole.entities.FileIndex.create({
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
  let sent;
  try {
    sent = await tgApi(token, "copyMessage", { chat_id: msg.chat.id, from_chat_id: ur.chat_id, message_id: ur.message_id });
  } catch (e) {
    await tgApi(token, "sendMessage", { chat_id: msg.chat.id, text: "❌ File bhej nahi paya — shayad file channel se delete ho gayi ho. Nayi file search karo." });
    return;
  }
  await base44.asServiceRole.entities.UnlockRequest.update(ur.id, {
    delivered: true,
    delivered_at: new Date().toISOString(),
  });
  const mins = settings.auto_delete_minutes || 30;
  await tgApi(token, "sendMessage", {
    chat_id: msg.chat.id,
    text: `📥 File aapki!\n\n⚠️ Ye file ${mins} minute baad auto-delete ho jayegi. Time pe save kar lo.`,
  });
  waitUntil((async () => {
    await new Promise((r) => setTimeout(r, mins * 60 * 1000));
    try {
      await tgApi(token, "deleteMessage", { chat_id: msg.chat.id, message_id: sent.message_id });
    } catch (e) {}
  })());
}