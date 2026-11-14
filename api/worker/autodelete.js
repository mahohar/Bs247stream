import { data } from "../_lib/base44.js";
import { tgApi } from "../_lib/telegram.js";
import { authorized, json, loadSettings, num } from "../_lib/worker.js";

const MAX_ATTEMPTS = 5;
const LIMIT = num(process.env.AUTODELETE_BATCH, 50, 1, 100);
const GONE_HINTS = [
  "message to delete not found",
  "message can't be deleted",
  "message can not be deleted",
  "message not found",
];

function isGoneError(message) {
  const m = String(message || "").toLowerCase();
  return GONE_HINTS.some((h) => m.includes(h));
}

export default async function handler(req, res) {
  if (!authorized(req)) return json(res, { error: "Forbidden" }, 403);

  try {
    const now = new Date().toISOString();
    const items = await data.filter(
      "PendingDelete",
      { done: false, delete_at: { $lte: now } },
      { sort: "delete_at", limit: LIMIT }
    );

    let deleted = 0;
    let gone = 0;
    let failed = 0;
    let pending = 0;
    const cache = new Map();

    for (const item of items) {
      const key = item.settings_id || "";
      let s = cache.get(key);
      if (s === undefined) {
        if (key) {
          s = await data.get("BotSettings", key).catch(() => null);
        } else {
          s = await loadSettings().catch(() => null);
        }
        cache.set(key, s);
      }
      const attempts = Number(item.attempts || 0) + 1;

      if (!s || !s.bot_token) {
        if (attempts >= MAX_ATTEMPTS) {
          await data.update("PendingDelete", item.id, {
            done: true,
            status: "failed",
            attempts,
            last_error: "bot token missing",
          });
          failed++;
        } else {
          await data.update("PendingDelete", item.id, {
            attempts,
            status: "pending",
            last_error: "bot token missing",
          });
          pending++;
        }
        continue;
      }

      try {
        await tgApi(s.bot_token, "deleteMessage", {
          chat_id: item.chat_id,
          message_id: item.message_id,
        });
        await data.update("PendingDelete", item.id, {
          done: true,
          status: "deleted",
          attempts,
          last_error: "",
        });
        deleted++;
      } catch (e) {
        const msg = (e && e.message) || "error";
        if (isGoneError(msg)) {
          await data.update("PendingDelete", item.id, {
            done: true,
            status: "gone",
            attempts,
            last_error: msg.slice(0, 300),
          });
          gone++;
        } else if (attempts >= MAX_ATTEMPTS) {
          await data.update("PendingDelete", item.id, {
            done: true,
            status: "failed",
            attempts,
            last_error: msg.slice(0, 300),
          });
          failed++;
        } else {
          await data.update("PendingDelete", item.id, {
            attempts,
            status: "pending",
            last_error: msg.slice(0, 300),
          });
          pending++;
        }
      }
    }

    return json(res, {
      ok: true,
      worker: "vercel",
      picked: items.length,
      deleted,
      gone,
      failed,
      retry_pending: pending,
    });
  } catch (error) {
    return json(res, { error: String(error.message || error) }, 500);
  }
}