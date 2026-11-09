import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, tgApi } from '../../shared/telegram.ts';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Flood-safe pacing: Telegram ~20 copy/min per channel allowed.
// Har batch me max 12 files, copy ke beech 1.4s gap => ~12-14/min (limit ke andar).
const BATCH = 12;
const GAP_MS = 1400;
const LOCK_MS = 90000;

function retryAfterSeconds(msg) {
  const m = String(msg).match(/retry after[^0-9]*(\d+)/i);
  if (m) return Math.min(900, Math.max(15, Number(m[1])));
  return 60;
}

function isFlood(msg) {
  return /too many requests|flood|retry after/i.test(String(msg));
}

async function statusOf(base44, s) {
  const total = await base44.asServiceRole.entities.FileIndex.count({});
  const resumeAt = s.forward_paused_until ? Date.parse(s.forward_paused_until) : 0;
  const pausedSeconds = resumeAt > Date.now() ? Math.ceil((resumeAt - Date.now()) / 1000) : 0;
  const lockAt = s.forward_lock_until ? Date.parse(s.forward_lock_until) : 0;
  return {
    running: !!s.forward_running,
    target: s.forward_target || '',
    done: Number(s.forward_done || 0),
    failed: Number(s.forward_failed || 0),
    total,
    last_error: s.forward_last_error || '',
    paused: pausedSeconds > 0,
    paused_seconds: pausedSeconds,
    busy: lockAt > Date.now(),
    per_minute: BATCH,
  };
}

// Ek batch: cursor (forward_last_date) ke aage se max `limit` files copy karta hai
async function runBatch(base44, s, limit) {
  const q = s.id ? { settings_id: s.id } : {};
  if (s.forward_last_date) q.created_date = { $gt: s.forward_last_date };
  const page = await base44.asServiceRole.entities.FileIndex.filter(q, { sort: 'created_date', limit });

  let done = Number(s.forward_done || 0);
  let failed = Number(s.forward_failed || 0);
  let lastDate = s.forward_last_date || '';
  let floodWait = 0;
  let failMsg = '';
  let copied = 0;

  for (const item of page.items) {
    // index record adhura ho to usko chhod kar aage badho (warna loop atak jata hai)
    if (!item.chat_id || !item.message_id) {
      lastDate = item.created_date;
      continue;
    }
    try {
      await tgApi(s.bot_token, 'copyMessage', {
        chat_id: s.forward_target,
        from_chat_id: String(item.chat_id),
        message_id: item.message_id,
      });
      done += 1;
      copied += 1;
    } catch (e) {
      const msg = String(e.message || '');
      if (isFlood(msg)) {
        floodWait = retryAfterSeconds(msg);
        break;
      }
      failed += 1;
      if (!failMsg) failMsg = msg.replace(/^Telegram copyMessage: /, '').slice(0, 160);
    }
    lastDate = item.created_date;
    await sleep(GAP_MS);
  }

  return { done, failed, lastDate, floodWait, failMsg, copied, scanned: page.items.length };
}

export default async function(req) {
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
    const target = String(body.target || '').trim();
    const reset = body.reset !== false;
    if (!target) return Response.json({ error: 'missing_target' }, { status: 400 });
    if (!s.bot_token) return Response.json({ error: 'no_bot' }, { status: 400 });
    try {
      await tgApi(s.bot_token, 'getChat', { chat_id: target });
    } catch (e) {
      return Response.json({ error: 'Target channel nahi mila — bot ko us channel me admin banao. (' + e.message + ')' }, { status: 400 });
    }
    const patch = { forward_target: target, forward_running: true, forward_last_error: '', forward_paused_until: '', forward_lock_until: '' };
    if (reset) Object.assign(patch, { forward_done: 0, forward_failed: 0, forward_last_date: '' });
    await B.update(s.id, patch);
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  if (action === 'stop') {
    await B.update(s.id, { forward_running: false, forward_paused_until: '', forward_lock_until: '' });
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
      await B.update(s.id, { forward_lock_until: '', forward_last_error: 'Batch fail: ' + String(e.message || e).slice(0, 160) });
      return Response.json(await statusOf(base44, await getSettings(base44)));
    }

    const patch = {
      forward_done: res.done,
      forward_failed: res.failed,
      forward_last_date: res.lastDate,
      forward_lock_until: '',
    };
    if (res.floodWait) {
      patch.forward_paused_until = new Date(Date.now() + res.floodWait * 1000).toISOString();
      patch.forward_last_error = `Telegram flood limit — ${res.floodWait}s baad khud resume hoga (auto).`;
    } else if (res.failMsg) {
      patch.forward_last_error = `${res.failed} files skip hui — Telegram: ${res.failMsg}`;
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