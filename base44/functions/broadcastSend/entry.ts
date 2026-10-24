import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { getSettings, tgApi } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const settings = await getSettings(base44);
    if (!settings || !settings.bot_token) {
      return Response.json({ error: 'Bot setup pehle karo (Admin > Setup)' }, { status: 400 });
    }

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const text = String(body.text || "").trim();
    if (!text) return Response.json({ error: 'empty_message' }, { status: 400 });

    let total = 0;
    let cursor = undefined;
    do {
      const page = await base44.asServiceRole.entities.BotUser.list({ limit: 200, ...(cursor ? { cursor } : {}) });
      const items = page.items || [];
      for (let i = 0; i < items.length; i += 6) {
        const batch = items.slice(i, i + 6);
        await Promise.allSettled(batch.map((u) =>
          tgApi(settings.bot_token, 'sendMessage', { chat_id: Number(u.telegram_id), text, parse_mode: "HTML" })
        ));
        await new Promise((r) => setTimeout(r, 1200));
      }
      total += items.length;
      cursor = page.next_cursor;
    } while (cursor);
    return Response.json({ ok: true, sent_to: total });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}