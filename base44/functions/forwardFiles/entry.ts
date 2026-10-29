import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, tgApi } from '../../shared/telegram.ts';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Flood-safe pacing: Telegram ~20 copy/min per channel allowed.
// Har tick me max 12 files, copy ke beech 1.4s gap => ~12-14/min (limit ke andar).
const BATCH = 12;
const GAP_MS = 1400;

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
  return {
    running: !!s.forward_running,
    target: s.forward_target || '',
    done: Number(s.forward_done || 0),
    failed: Number(s.forward_failed || 0),
    total,
    last_error: s.forward_last_error || '',
    paused: pausedSeconds > 0,
    paused_seconds: pausedSeconds,
    per_minute: BATCH,
  };
}

export default async function(req) {
  const base44 = createClientFromRequest(req);
  let body = {};
  try { body = await req.json(); } catch (e) {}
  const action = String(body.action || 'status');
  let s = await getSettings(base44);
  if (!s) return Response.json({ error: 'not_configured' }, { status: 400 });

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
    const patch = { forward_target: target, forward_running: true, forward_last_error: '', forward_paused_until: '' };
    if (reset) Object.assign(patch, { forward_done: 0, forward_failed: 0, forward_last_date: '' });
    await B.update(s.id, patch);
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  if (action === 'stop') {
    await B.update(s.id, { forward_running: false, forward_paused_until: '' });
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  if (action === 'tick' || action === 'auto') {
    const st = await statusOf(base44, s);
    if (!s.forward_running) return Response.json({ ...st, tick_done: true });
    if (!s.forward_target || !s.bot_token) return Response.json(st);
    // Flood pause chal raha hai — kuch nahi bhejna, timer ke baad khud resume hoga
    if (st.paused) return Response.json(st);

    const q = s.id ? { settings_id: s.id } : {};
    if (s.forward_last_date) q.created_date = { $gt: s.forward_last_date };
    const page = await base44.asServiceRole.entities.FileIndex.filter(q, { sort: 'created_date', limit: BATCH });

    let done = Number(s.forward_done || 0);
    let failed = Number(s.forward_failed || 0);
    let lastDate = s.forward_last_date || '';
    let floodWait = 0;
    let lastError = '';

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
      } catch (e) {
        const msg = String(e.message || '');
        if (isFlood(msg)) {
          floodWait = retryAfterSeconds(msg);
          lastError = `Telegram flood limit — ${floodWait}s baad khud resume hoga (auto).`;
          break;
        }
        failed += 1;
      }
      lastDate = item.created_date;
      await sleep(GAP_MS);
    }

    const patch = { forward_done: done, forward_failed: failed, forward_last_date: lastDate };
    if (floodWait) {
      patch.forward_paused_until = new Date(Date.now() + floodWait * 1000).toISOString();
      patch.forward_last_error = lastError;
    } else if (s.forward_last_error) {
      patch.forward_last_error = '';
    }
    await B.update(s.id, patch);
    s = await getSettings(base44);
    return Response.json({ ...(await statusOf(base44, s)), tick_done: !floodWait && page.items.length < BATCH });
  }

  return Response.json(await statusOf(base44, s));
}