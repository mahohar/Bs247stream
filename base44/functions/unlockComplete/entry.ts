import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, getSettingsById } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const token = String(body.token || "").trim();
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

    const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
    const ur = page.items[0];
    if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });

    const settings = ur.settings_id ? await getSettingsById(base44, ur.settings_id) : await getSettings(base44);
    if (!settings) return Response.json({ error: 'not_configured' }, { status: 400 });

    if (ur.unlocked) {
      return Response.json({ ok: true, already: true, bot_username: settings.bot_username || "" });
    }
    if (new Date(ur.expires_at) < new Date()) {
      return Response.json({ error: 'expired' }, { status: 400 });
    }
    const elapsed = Date.now() - new Date(ur.created_date).getTime();
    const needed = (settings.unlock_seconds != null ? settings.unlock_seconds : 60) * 1000;
    if (elapsed < needed) {
      return Response.json({
        error: 'wait',
        remaining_seconds: Math.ceil((needed - elapsed) / 1000),
      }, { status: 400 });
    }
    await base44.asServiceRole.entities.UnlockRequest.update(ur.id, { unlocked: true });
    return Response.json({ ok: true, bot_username: settings.bot_username || "" });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}