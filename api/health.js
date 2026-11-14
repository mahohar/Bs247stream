import { configured, data } from "./_lib/base44.js";
import { tgApi } from "./_lib/telegram.js";
import { json, loadSettings } from "./_lib/worker.js";

// Light health check: never returns secrets, only booleans and short messages.
export default async function handler(req, res) {
  const checks = {};
  checks.env = {
    app_id: Boolean(process.env.BASE44_APP_ID),
    api_token: Boolean(process.env.BASE44_API_TOKEN),
    cron_secret: Boolean(process.env.CRON_SECRET || process.env.WORKER_KEY),
  };

  if (!configured()) {
    checks.database = { ok: false, message: "BASE44_APP_ID / BASE44_API_TOKEN not set" };
    return json(res, { ok: false, checks }, 503);
  }

  let settings = null;
  try {
    settings = await loadSettings();
    checks.database = { ok: true, settings: Boolean(settings) };
  } catch (e) {
    checks.database = { ok: false, message: String(e.message || e).slice(0, 160) };
  }

  if (settings && settings.bot_token) {
    try {
      const me = await tgApi(settings.bot_token, "getMe", {});
      checks.telegram = { ok: true, username: me && me.username ? String(me.username) : null };
    } catch (e) {
      checks.telegram = { ok: false, message: String(e.message || e).slice(0, 160) };
    }
  } else {
    checks.telegram = { ok: false, message: "bot token missing in settings" };
  }

  if (checks.database.ok) {
    try {
      const due = await data.count("PendingDelete", { done: false });
      checks.queue = { ok: true, pending_delete: due };
    } catch (e) {
      checks.queue = { ok: false, message: String(e.message || e).slice(0, 160) };
    }
  }

  const ok = checks.env.app_id && checks.env.api_token && checks.database.ok;
  return json(res, { ok: Boolean(ok), worker: "vercel", checks }, ok ? 200 : 503);
}