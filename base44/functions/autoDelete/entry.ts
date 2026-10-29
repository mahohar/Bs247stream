import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, getSettingsById, tgApi } from '../../shared/telegram.ts';

const MAX_ATTEMPTS = 5;
const GONE_HINTS = ["message to delete not found", "message can't be deleted", "message can not be deleted", "message not found"];

function isGoneError(message) {
  const m = String(message || "").toLowerCase();
  return GONE_HINTS.some((h) => m.includes(h));
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const now = new Date().toISOString();
    const items = [];
    for (let batch = 0; batch < 3; batch++) {
      const page = await base44.asServiceRole.entities.PendingDelete.filter(
        { done: false, delete_at: { $lte: now } },
        { limit: 100 }
      );
      if (!page.items.length) break;
      items.push(...page.items);
      if (page.items.length < 100) break;
    }

    const cache = new Map();
    let deleted = 0;
    let gone = 0;
    let failed = 0;
    let pending = 0;

    for (const item of items) {
      const key = item.settings_id || "";
      let s = cache.get(key);
      if (s === undefined) {
        s = key ? await getSettingsById(base44, key) : await getSettings(base44);
        cache.set(key, s);
      }
      const attempts = Number(item.attempts || 0) + 1;

      if (!s || !s.bot_token) {
        if (attempts >= MAX_ATTEMPTS) {
          await base44.asServiceRole.entities.PendingDelete.update(item.id, {
            done: true, status: "failed", attempts, last_error: "bot token missing",
          });
          failed++;
        } else {
          await base44.asServiceRole.entities.PendingDelete.update(item.id, {
            attempts, status: "pending", last_error: "bot token missing",
          });
          pending++;
        }
        continue;
      }

      try {
        await tgApi(s.bot_token, "deleteMessage", { chat_id: item.chat_id, message_id: item.message_id });
        await base44.asServiceRole.entities.PendingDelete.update(item.id, {
          done: true, status: "deleted", attempts, last_error: "",
        });
        deleted++;
      } catch (e) {
        const msg = e && e.message ? e.message : "error";
        if (isGoneError(msg)) {
          await base44.asServiceRole.entities.PendingDelete.update(item.id, {
            done: true, status: "gone", attempts, last_error: msg.slice(0, 300),
          });
          gone++;
        } else if (attempts >= MAX_ATTEMPTS) {
          await base44.asServiceRole.entities.PendingDelete.update(item.id, {
            done: true, status: "failed", attempts, last_error: msg.slice(0, 300),
          });
          failed++;
        } else {
          await base44.asServiceRole.entities.PendingDelete.update(item.id, {
            attempts, status: "pending", last_error: msg.slice(0, 300),
          });
          pending++;
        }
      }
    }

    return Response.json({
      ok: true,
      picked: items.length,
      deleted,
      gone,
      failed,
      retry_pending: pending,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}