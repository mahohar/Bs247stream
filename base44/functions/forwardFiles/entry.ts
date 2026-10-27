import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, tgApi } from '../../shared/telegram.ts';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function statusOf(base44, s) {
  const total = await base44.asServiceRole.entities.FileIndex.count({});
  return {
    running: !!s.forward_running,
    target: s.forward_target || '',
    done: Number(s.forward_done || 0),
    failed: Number(s.forward_failed || 0),
    total,
    last_error: s.forward_last_error || '',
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
    const patch = { forward_target: target, forward_running: true, forward_last_error: '' };
    if (reset) Object.assign(patch, { forward_done: 0, forward_failed: 0, forward_last_date: '' });
    await B.update(s.id, patch);
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  if (action === 'stop') {
    await B.update(s.id, { forward_running: false });
    s = await getSettings(base44);
    return Response.json(await statusOf(base44, s));
  }

  if (action === 'tick') {
    if (!s.forward_running) return Response.json({ ...(await statusOf(base44, s)), tick_done: true });
    if (!s.forward_target || !s.bot_token) return Response.json(await statusOf(base44, s));
    const q = s.id ? { settings_id: s.id } : {};
    if (s.forward_last_date) q.created_date = { $gt: s.forward_last_date };
    const page = await base44.asServiceRole.entities.FileIndex.filter(q, { sort: 'created_date', limit: 10 });
    let done = Number(s.forward_done || 0);
    let failed = Number(s.forward_failed || 0);
    let lastDate = s.forward_last_date || '';
    let lastError = '';
    for (const item of page.items) {
      if (!item.chat_id || !item.message_id) continue;
      try {
        await tgApi(s.bot_token, 'copyMessage', {
          chat_id: s.forward_target,
          from_chat_id: String(item.chat_id),
          message_id: item.message_id,
        });
        done += 1;
      } catch (e) {
        const msg = String(e.message || '');
        if (msg.includes('Too Many Requests') || msg.includes('flood')) {
          lastError = 'Telegram flood limit aa gayi — kuch minute ruk kar Resume dabao.';
          break;
        }
        failed += 1;
      }
      lastDate = item.created_date;
      await sleep(1200);
    }
    const patch = { forward_done: done, forward_failed: failed, forward_last_date: lastDate };
    if (lastError) { patch.forward_last_error = lastError; patch.forward_running = false; }
    await B.update(s.id, patch);
    s = await getSettings(base44);
    return Response.json({ ...(await statusOf(base44, s)), tick_done: page.items.length < 10 && !lastError });
  }

  return Response.json(await statusOf(base44, s));
}