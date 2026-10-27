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

    const filePage = await base44.asServiceRole.entities.FileIndex.get(ur.file_index_id).catch(() => null);
    const needed = (settings.unlock_seconds != null ? settings.unlock_seconds : 60) * 1000;
    const elapsed = Date.now() - new Date(ur.created_date).getTime();
    const remaining = Math.max(0, Math.ceil((needed - elapsed) / 1000));
    return Response.json({
      ok: true,
      file_name: filePage ? filePage.file_name : "File",
      ad_links: settings.ad_links || [],
      unlock_seconds: settings.unlock_seconds != null ? settings.unlock_seconds : 60,
      remaining_seconds: remaining,
      clicked_indexes: Array.isArray(ur.clicked_indexes) ? ur.clicked_indexes : [],
      unlocked: !!ur.unlocked,
      delivered: !!ur.delivered,
      expired: new Date(ur.expires_at) < new Date(),
      bot_username: settings.bot_username || "",
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}