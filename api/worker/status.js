import { data } from "../_lib/base44.js";
import { authorized, json, loadSettings } from "../_lib/worker.js";

// Read-only snapshot for the admin console. No Telegram calls, so it stays fast.
export default async function handler(req, res) {
  if (!authorized(req)) return json(res, { error: "Forbidden" }, 403);

  try {
    const s = await loadSettings();
    if (!s) return json(res, { ok: false, error: "not_configured" });

    const total = await data.count("FileIndex", { settings_id: s.id }).catch(() => 0);
    const pendingDelete = await data.count("PendingDelete", { done: false }).catch(() => 0);
    const pauseAt = s.forward_paused_until ? Date.parse(s.forward_paused_until) : 0;
    const lockAt = s.forward_lock_until ? Date.parse(s.forward_lock_until) : 0;

    return json(res, {
      ok: true,
      worker: "vercel",
      forward: {
        running: !!s.forward_running,
        target: s.forward_target || "",
        done: Number(s.forward_done || 0),
        failed: Number(s.forward_failed || 0),
        total: Number(total) || 0,
        remaining: Math.max(0, (Number(total) || 0) - Number(s.forward_done || 0) - Number(s.forward_failed || 0)),
        last_tick: s.forward_last_tick || "",
        last_error: s.forward_last_error || "",
        caught_up: !!s.forward_caught_up,
        paused_seconds: pauseAt > Date.now() ? Math.ceil((pauseAt - Date.now()) / 1000) : 0,
        busy: lockAt > Date.now(),
        skipped_chats: Array.isArray(s.forward_dead_chats) ? s.forward_dead_chats.length : 0,
        bot: s.bot_username || "",
      },
      autodelete: {
        pending: Number(pendingDelete) || 0,
        minutes: Number(s.auto_delete_minutes || 0),
        enabled: !!s.clean_chat,
      },
    });
  } catch (e) {
    return json(res, { ok: false, error: "database", message: String(e.message || e).slice(0, 200) }, 502);
  }
}