import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, tgApi } from '../../shared/telegram.ts';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Flood-safe pacing: Telegram allows about 20 copies per minute into one channel.
// 12 files per batch with a 3s gap stays inside that limit, so the pump stops
// tripping flood limits (a constant flood pause looked like forwarding had stopped).
const BATCH = 12;
const GAP_MS = 3000;
const LOCK_MS = 150000;
// A source chat is only skipped after repeated errors, never on the first one.
const DEAD_AFTER = 2;

function retryAfterSeconds(msg) {
  const m = String(msg).match(/retry after[^0-9]*(\d+)/i);
  if (m) return Math.min(900, Math.max(15, Number(m[1])));
  return 60;
}

function isFlood(msg) {
  return /too many requests|flood|retry after/i.test(String(msg));
}

// Errors that mean this source channel can never be copied from with the current bot.
function isUnreachable(msg) {
  return /chat not found|chat_not_found|peer_id_invalid|not enough rights|bot was kicked|bot is not a member|channel_invalid/i.test(
    String(msg)
  );
}

async function statusOf(base44, s) {
  const total = await base44.asServiceRole.entities.FileIndex.count({ settings_id: s.id }).catch(() => 0);
  const done = Number(s.forward_done || 0);
  const failed = Number(s.forward_failed || 0);
  const resumeAt = s.forward_paused_until ? Date.parse(s.forward_paused_until) : 0;
  const pausedSeconds = resumeAt > Date.now() ? Math.ceil((resumeAt - Date.now()) / 1000) : 0;
  const lockAt = s.forward_lock_until ? Date.parse(s.forward_lock_until) : 0;
  return {
    running: !!s.forward_running,
    target: s.forward_target || '',
    done,
    failed,
    total,
    remaining: Math.max(0, Number(total) - done - failed),
    last_error: s.forward_last_error || '',
    skipped_chats: Array.isArray(s.forward_dead_chats) ? s.forward_dead_chats : [],
    chat_errors: Array.isArray(s.forward_chat_errors) ? s.forward_chat_errors : [],
    paused: pausedSeconds > 0,
    paused_seconds: pausedSeconds,
    busy: lockAt > Date.now(),
    per_minute: Math.round(60000 / GAP_MS),
    last_tick: s.forward_last_tick || '',
    caught_up: !!s.forward_caught_up,
    flood_pauses: Number(s.forward_flood_pauses || 0),
  };
}

// One batch: cursor ke aage se max `limit` files copy karta hai.
// Cursor = created_date + usi timestamp ke already-process ids, warna bulk-import ki hui
// files (jinka created_date bilkul same hota hai) hamesha wahi 12 records deti rehti hain.
// On flood the batch breaks WITHOUT moving the cursor, so nothing is skipped.
async function runBatch(base44, s, limit) {
  const dead = new Set((Array.isArray(s.forward_dead_chats) ? s.forward_dead_chats : []).map(String));
  const chatErrors = (Array.isArray(s.forward_chat_errors) ? s.forward_chat_errors : [])
    .filter((e) => e && e.chat_id)
    .map((e) => ({ chat_id: String(e.chat_id), error: String(e.error || ''), count: Number(e.count) || 0 }));
  const cursor = s.forward_last_date || '';
  let lastIds = Array.isArray(s.forward_last_ids) ? s.forward_last_ids.map(String) : [];

  const q = {};
  if (s.id) q.settings_id = s.id;
  if (cursor) {
    q.$or = lastIds.length
      ? [{ created_date: { $gt: cursor } }, { created_date: cursor, id: { $nin: lastIds } }]
      : [{ created_date: { $gt: cursor } }];
  }
  if (dead.size) q.chat_id = { $nin: [...dead] };

  const page = await base44.asServiceRole.entities.FileIndex.filter(q, { sort: 'created_date', limit });

  let done = Number(s.forward_done || 0);
  let failed = Number(s.forward_failed || 0);
  let lastDate = cursor;
  let floodWait = 0;
  let failMsg = '';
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

  for (const item of page.items) {
    // index record adhura ho to usko chhod kar aage badho (warna loop atak jata hai)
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
      await tgApi(s.bot_token, 'copyMessage', {
        chat_id: s.forward_target,
        from_chat_id: from,
        message_id: item.message_id,
      });
      done += 1;
      copied += 1;
      const entry = chatErrors.find((e) => e.chat_id === from);
      if (entry) entry.count = 0;
    } catch (e) {
      const msg = String(e.message || '');
      if (isFlood(msg)) {
        // Flood: cursor yahin rukta hai, isliye koi file skip nahi hoti.
        floodWait = retryAfterSeconds(msg);
        break;
      }
      if (isUnreachable(msg)) {
        noteChatError(from, msg.replace(/^Telegram copyMessage: /, '').slice(0, 120));
        skipped += 1;
      } else {
        failed += 1;
        if (!failMsg) failMsg = msg.replace(/^Telegram copyMessage: /, '').slice(0, 160);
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
    scanned: page.items.length,
  };
}

export default async function (req) {
  const base44 = createClientFromRequest(req);
  let body = {};
  try { body = await req.json(); } catch (e) {}
  const action = String(body.action || 'status');
  let s = await getSettings(base44);
  if (!s) return Response.json({ error: 'not_configured' }, { status: 400 });

  // Target badalna / rokna / status sirf admin kar sakta hai.
  // 'tick'/'auto' scheduled "Forward Pump" workflow bina user session ke call karta hai, isliye
  // server-side pump key (settings me, sirf admin read kar sakta hai) ya admin session zaroori hai.
  // Anonymous caller kabhi pump nahi chala sakta.
  const expectedKey = String(s.forward_pump_key || '');
  const keyOk = Boolean(expectedKey) && String(body.key || '') === expectedKey;
  if (!keyOk) {
    const user = await base44.auth.me().catch(() => null);
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const B = base44.asServiceRole.entities.BotSettings;

  if (action === 'start') {
    const target = String(body.target || s.forward_target || '').trim();
    if (!target) return Response.json({ error: 'missing_target' }, { status: 400 });
    if (!s.bot_token) return Response.json({ error: 'no_bot' }, { status: 400 });
    try {
      await tgApi(s.bot_token, 'getChat', { chat_id: target });
    } catch (e) {
      return Response.json(
        { error: 'Target channel not found. Add the bot as an admin in that channel and try again. (' + e.message + ')' },
        { status: 400 }
      );
    }
    // Progress (cursor) is never cleared here, so restarting never re-sends old files.
    await B.update(s.id, {
      forward_target: target,
      forward_running: true,
      forward_last_error: '',
      forward_paused_until: '',
      forward_lock_until: '',
      forward_caught_up: false,
    });
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  // Admin deliberately wants to send everything again from the first file.
  if (action === 'rewind') {
    const target = String(body.target || s.forward_target || '').trim();
    if (!target) return Response.json({ error: 'missing_target' }, { status: 400 });
    await B.update(s.id, {
      forward_target: target,
      forward_running: true,
      forward_done: 0,
      forward_failed: 0,
      forward_last_date: '',
      forward_last_ids: [],
      forward_dead_chats: [],
      forward_chat_errors: [],
      forward_last_error: '',
      forward_paused_until: '',
      forward_lock_until: '',
      forward_caught_up: false,
    });
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  if (action === 'stop') {
    await B.update(s.id, { forward_running: false, forward_paused_until: '', forward_lock_until: '' });
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  // Skipped channels ko dobara queue me lao (bot ko channel me add karne ke baad).
  if (action === 'retry_chats') {
    const dead = Array.isArray(s.forward_dead_chats) ? s.forward_dead_chats : [];
    let rewindTo = '';
    for (const c of dead) {
      const p = await base44.asServiceRole.entities.FileIndex.filter(
        { settings_id: s.id, chat_id: String(c) },
        { sort: 'created_date', limit: 1 }
      ).catch(() => null);
      const d = p?.items?.[0]?.created_date;
      if (d && (!rewindTo || d < rewindTo)) rewindTo = d;
    }
    const patch = { forward_dead_chats: [], forward_chat_errors: [], forward_last_error: '' };
    if (rewindTo) {
      patch.forward_last_date = rewindTo;
      patch.forward_last_ids = [];
    }
    await B.update(s.id, patch);
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  if (action === 'tick' || action === 'auto') {
    if (!s.forward_running) return Response.json({ ...(await statusOf(base44, s)), tick_done: true });
    if (!s.forward_target || !s.bot_token) return Response.json(await statusOf(base44, s));

    const st = await statusOf(base44, s);
    // Flood cooldown chal raha hai — kuch nahi bhejna, timer ke baad khud resume hoga
    if (st.paused) return Response.json(st);
    // Koi batch pehle se chal raha hai (workflow ya admin panel) — double copy se bacho
    if (st.busy) return Response.json({ ...st, tick_done: true });

    await B.update(s.id, { forward_lock_until: new Date(Date.now() + LOCK_MS).toISOString() });

    let res;
    try {
      res = await runBatch(base44, s, BATCH);
    } catch (e) {
      await B.update(s.id, {
        forward_lock_until: '',
        forward_last_tick: new Date().toISOString(),
        forward_last_error: 'Batch failed: ' + String(e.message || e).slice(0, 160),
      });
      return Response.json(await statusOf(base44, await getSettings(base44)));
    }

    const patch = {
      forward_done: res.done,
      forward_failed: res.failed,
      forward_last_date: res.lastDate,
      forward_last_ids: res.lastIds || [],
      forward_dead_chats: res.dead || [],
      forward_chat_errors: res.chatErrors || [],
      forward_lock_until: '',
      forward_last_tick: new Date().toISOString(),
      forward_caught_up: false,
    };
    if (res.floodWait) {
      patch.forward_paused_until = new Date(Date.now() + res.floodWait * 1000).toISOString();
      patch.forward_flood_pauses = Number(s.forward_flood_pauses || 0) + 1;
      patch.forward_last_error = `Telegram flood limit hit — forwarding resumes by itself in ${res.floodWait}s. Nothing was skipped.`;
    } else if (res.failMsg) {
      patch.forward_last_error = `${res.failed} files could not be copied — Telegram: ${res.failMsg}`;
    } else if (res.dead.length && res.copied === 0) {
      patch.forward_last_error = `Bot cannot reach ${res.dead.length} source channel(s) — skipped for now. Add the bot there, then press "Retry skipped channels".`;
    } else if (res.skipped) {
      patch.forward_last_error = `${res.skipped} files skipped — their source channel is not accessible to the bot (deleted or bot removed).`;
    } else if (res.scanned === 0) {
      patch.forward_caught_up = true;
      patch.forward_last_error = '';
    } else {
      patch.forward_last_error = '';
    }
    await B.update(s.id, patch);
    s = await getSettings(base44);
    return Response.json({
      ...(await statusOf(base44, s)),
      copied: res.copied,
      tick_done: !res.floodWait && res.scanned < BATCH,
    });
  }

  return Response.json(await statusOf(base44, s));
}