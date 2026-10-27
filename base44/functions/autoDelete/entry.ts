import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, getSettingsById, tgApi } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date().toISOString();
    const page = await base44.asServiceRole.entities.PendingDelete.filter(
      { done: false, delete_at: { $lte: now } },
      { limit: 50 }
    );
    const cache = new Map();
    let deleted = 0;
    let failed = 0;
    for (const item of page.items) {
      const key = item.settings_id || "";
      let s = cache.get(key);
      if (s === undefined) {
        s = key ? await getSettingsById(base44, key) : await getSettings(base44);
        cache.set(key, s);
      }
      if (s && s.bot_token) {
        try {
          await tgApi(s.bot_token, "deleteMessage", { chat_id: item.chat_id, message_id: item.message_id });
          deleted++;
        } catch (e) {
          failed++;
        }
      }
      await base44.asServiceRole.entities.PendingDelete.update(item.id, { done: true });
    }
    return Response.json({ ok: true, processed: page.items.length, deleted, failed });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}