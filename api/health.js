import { configured, tokenValid } from "./_lib/base44.js";
import { findAdmin, sessionSecretReady } from "./_lib/adminAuth.js";
import { tgApi } from "./_lib/telegram.js";
import { json, loadSettings } from "./_lib/worker.js";

// Readiness report for the admin console. Booleans and short messages only —
// a secret value is never read out or returned.
export default async function handler(req, res) {
  const checks = {
    env: {
      app_id: Boolean(process.env.BASE44_APP_ID),
      api_token: Boolean(process.env.BASE44_API_TOKEN),
      cron_secret: Boolean(process.env.CRON_SECRET),
      worker_key: Boolean(process.env.WORKER_KEY),
      admin_session_secret: sessionSecretReady(),
    },
  };

  if (!configured()) {
    checks.database = { ok: false, message: "BASE44_APP_ID / BASE44_API_TOKEN not set" };
    return json(res, { ok: false, checks }, 200);
  }

  checks.auth = { ok: await tokenValid() };

  let settings = null;
  try {
    settings = await loadSettings();
    checks.database = { ok: true, settings: Boolean(settings) };
  } catch (e) {
    checks.database = { ok: false, message: String(e.message || e).slice(0, 160) };
  }

  try {
    const admin = await findAdmin();
    checks.admin = { ok: Boolean(admin), locked: Boolean(admin) };
  } catch (e) {
    checks.admin = { ok: false, message: String(e.message || e).slice(0, 160) };
  }

  if (settings && settings.bot_token) {
    try {
      const me = await tgApi(settings.bot_token, "getMe", {});
      checks.telegram = { ok: true, username: (me && me.username) || null };
    } catch (e) {
      checks.telegram = { ok: false, message: String(e.message || e).slice(0, 160) };
    }
  } else {
    checks.telegram = { ok: false, message: "Bot token is not saved in bot settings yet" };
  }

  const ready =
    checks.env.app_id &&
    checks.env.api_token &&
    checks.env.admin_session_secret &&
    checks.auth.ok &&
    checks.database.ok &&
    checks.telegram.ok;

  return json(res, { ok: Boolean(ready), worker: "vercel", checks }, 200);
}