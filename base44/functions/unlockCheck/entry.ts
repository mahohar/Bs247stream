import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const settings = await getSettings(base44);
    if (!settings) return Response.json({ error: 'not_configured' }, { status: 400 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const token = String(body.token || "").trim();
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

    const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
    const ur = page.items[0];
    if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });

    const filePage = await base44.asServiceRole.entities.FileIndex.get(ur.file_index_id).catch(() => null);
    return Response.json({
      ok: true,
      file_name: filePage ? filePage.file_name : "File",
      ad_links: settings.ad_links || [],
      unlock_seconds: settings.unlock_seconds || 60,
      unlocked: !!ur.unlocked,
      delivered: !!ur.delivered,
      expired: new Date(ur.expires_at) < new Date(),
      bot_username: settings.bot_username || "",
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}