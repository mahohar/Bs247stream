import { data } from "../_lib/base44.js";
import { tgApi } from "../_lib/telegram.js";
import { authorized, json, loadSettings, num } from "../_lib/worker.js";

// Same flood-safe pacing as the old Base44 function: Telegram allows about
// 20 copies per minute into one channel. Batch size stays under the Vercel
// function time limit (60s), and the schedule fills the gap.
const BATCH = num(process.env.FORWARD_BATCH, 8, 1, 12);
const GAP_MS = num(process.env.FORWARD_GAP_MS, 2500, 1000, 5000);
const LOCK_MS = 120000;
const DEAD_AFTER = 2;

function retryAfterSeconds(msg) {
  const m = String(msg).match(/retry after[^0-9]*(\d+)/i);
  if (m) return Math.min(900, Math.max(15, Number(m[1])));
  return 60;
}

function isFlood(msg) {
  return /too many requests|flood|retry after/i.test(String(msg));
}

function isUnreachable(msg) {
  return /chat not found|chat_not_found|peer_id_invalid|not enough rights|bot was kicked|bot is not a member|channel_invalid/i.test(
    String(msg)
  );
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function statusOf(s) {
  const total = await data.count("FileIndex", { settings_id: s.id }).catch(() => 0);
  const done = Number(s.forward_done || 0);
  const failed = Number(s.forward_failed || 0);
  const resumeAt = s.forward_paused_until ? Date.parse(s.forward_paused_until) : 0;
  const lockAt = s.forward_lock_until ? Date.parse(s.forward_lock_until) : 0;
  return {
    worker: "vercel",
    running: !!s.forward_running,
    target: s.forward_target || "",
    done,
    failed,
    total,
    remaining: Math.max(0, Number(total) - done - failed),
    last_error: s.forward_last_error || "",
    skipped_chats: Array.isArray(s.forward_dead_chats) ? s.forward_dead_chats : [],
    chat_errors: Array.isArray(s.forward_chat_errors) ? s.forward_chat_errors : [],
    paused: resumeAt > Date.now(),
    paused_seconds: resumeAt > Date.now() ? Math.ceil((resumeAt - Date.now()) / 1000) : 0,
    busy: lockAt > Date.now(),
    per_minute: Math.round(60000 / GAP_MS),
    last_tick: s.forward_last_tick || "",
    caught_up: !!s.forward_caught_up,
    flood_pauses: Number(s.forward_flood_pauses || 0),
  };
}

async function runBatch(s, limit) {
  const dead = new Set((Array.isArray(s.forward_dead_chats) ? s.forward_dead_chats : []).map(String));
  const chatErrors = (Array.isArray(s.forward_chat_errors) ? s.forward_chat_errors : [])
    .filter((e) => e && e.chat_id)
    .map((e) => ({ chat_id: String(e.chat_id), error: String(e.error || ""), count: Number(e.count) || 0 }));
  const cursor = s.forward_last_date || "";
  let lastIds = Array.isArray(s.forward_last_ids) ? s.forward_last_ids.map(String) : [];

  const q = {};
  if (s.id) q.settings_id = s.id;
  if (cursor) {
    q.$or = lastIds.length
      ? [{ created_date: { $gt: cursor } }, { created_date: cursor, id: { $nin: lastIds } }]
      : [{ created_date: { $gt: cursor } }];
  }
  if (dead.size) q.chat_id = { $nin: [...dead] };

  const items = await data.filter("FileIndex", q, { sort: "created_date", limit });

  let done = Number(s.forward_done || 0);
  let failed = Number(s.forward_failed || 0);
  let lastDate = cursor;
  let floodWait = 0;
  let failMsg = "";
  let copied = 0;
  let skipped = 0;

  const noteChatError = (chatId, message) => {
    const entry = chatErrors.find((e) => e.chat_id === chatId);
    if (entry) {
      entry.count += 1;
      entry.error = message;
    } else {
      chatErrors.push({ chat_id: chatId, error: message, count: 1 });
    }
    if (entry && entry.count >= DEAD_AFTER) dead.add(chatId);
  };

  const advance = (item) => {
    if (!lastDate || item.created_date > lastDate) {
      lastDate = item.created_date;
      lastIds = [item.id];
    } else if (item.created_date === lastDate && !lastIds.includes(item.id)) {
      lastIds.push(item.id);
    }
  };

  for (const item of items) {
    if (!item.chat_id || !item.message_id) {
      advance(item);
      continue;
    }
    const from = String(item.chat_id);
    if (dead.has(from)) {
      advance(item);
      skipped += 1;
      continue;
    }
    try {
      await tgApi(s.bot_token, "copyMessage", {
        chat_id: s.forward_target,
        from_chat_id: from,
        message_id: item.message_id,
      });
      done += 1;
      copied += 1;
      const entry = chatErrors.find((e) => e.chat_id === from);
      if (entry) entry.count = 0;
    } catch (e) {
      const msg = String((e && e.message) || "");
      if (isFlood(msg)) {
        // Flood: cursor yahin rukta hai, isliye koi file skip nahi hoti.
        floodWait = retryAfterSeconds(msg);
        break;
      }
      if (isUnreachable(msg)) {
        noteChatError(from, msg.replace(/^Telegram copyMessage: /, "").slice(0, 120));
        skipped += 1;
      } else {
        failed += 1;
        if (!failMsg) failMsg = msg.replace(/^Telegram copyMessage: /, "").slice(0, 160);
      }
    }
    advance(item);
    await sleep(GAP_MS);
  }

  return {
    done,
    failed,
    lastDate,
    lastIds,
    dead: [...dead],
    chatErrors: chatErrors.filter((e) => e.count > 0 || dead.has(e.chat_id)),
    floodWait,
    failMsg,
    copied,
    skipped,
    scanned: items.length,
  };
}

export default async function handler(req, res) {
  if (!authorized(req)) return json(res, { error: "Forbidden" }, 403);

  let s;
  try {
    s = await loadSettings();
  } catch (e) {
    return json(res, { error: "database", message: String(e.message || e) }, 502);
  }
  if (!s) return json(res, { error: "not_configured" }, 400);

  if (!s.forward_running) return json(res, { ...(await statusOf(s)), tick_done: true });
  if (!s.forward_target || !s.bot_token) return json(res, await statusOf(s));

  const st = await statusOf(s);
  if (st.paused) return json(res, st);
  if (st.busy) return json(res, { ...st, tick_done: true });

  await data.update("BotSettings", s.id, {
    forward_lock_until: new Date(Date.now() + LOCK_MS).toISOString(),
  });

  let result;
  try {
    result = await runBatch(s, BATCH);
  } catch (e) {
    await data.update("BotSettings", s.id, {
      forward_lock_until: "",
      forward_last_tick: new Date().toISOString(),
      forward_last_error: "Batch failed: " + String(e.message || e).slice(0, 160),
    });
    return json(res, { ...(await statusOf(await loadSettings())), error: "batch_failed" }, 502);
  }

  const patch = {
    forward_done: result.done,
    forward_failed: result.failed,
    forward_last_date: result.lastDate,
    forward_last_ids: result.lastIds || [],
    forward_dead_chats: result.dead || [],
    forward_chat_errors: result.chatErrors || [],
    forward_lock_until: "",
    forward_last_tick: new Date().toISOString(),
    forward_caught_up: false,
  };

  if (result.floodWait) {
    patch.forward_paused_until = new Date(Date.now() + result.floodWait * 1000).toISOString();
    patch.forward_flood_pauses = Number(s.forward_flood_pauses || 0) + 1;
    patch.forward_last_error = `Telegram flood limit hit — forwarding resumes by itself in ${result.floodWait}s. Nothing was skipped.`;
  } else if (result.failMsg) {
    patch.forward_last_error = `${result.failed} files could not be copied — Telegram: ${result.failMsg}`;
  } else if (result.dead.length && result.copied === 0) {
    patch.forward_last_error = `Bot cannot reach ${result.dead.length} source channel(s) — skipped for now. Add the bot there, then press "Retry skipped channels".`;
  } else if (result.skipped) {
    patch.forward_last_error = `${result.skipped} files skipped — their source channel is not accessible to the bot (deleted or bot removed).`;
  } else if (result.scanned === 0) {
    patch.forward_caught_up = true;
    patch.forward_last_error = "";
  } else {
    patch.forward_last_error = "";
  }

  await data.update("BotSettings", s.id, patch);
  const after = await loadSettings();
  return json(res, {
    ...(await statusOf(after)),
    copied: result.copied,
    tick_done: !result.floodWait && result.scanned < BATCH,
  });
}