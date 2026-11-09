import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';

const URL_RE = /^https?:\/\/[^\s<>"']+$/i;

// Site ke kisi bhi download button ke liye unlock — link unlock ke baad hi khulta hai
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const url = String(body.url || '').trim().slice(0, 1000);
    if (!URL_RE.test(url)) return Response.json({ error: 'invalid_url' }, { status: 400 });

    const settings = await getSettings(base44);
    if (!settings) return Response.json({ error: 'not_configured' }, { status: 400 });

    const token = crypto.randomUUID();
    await base44.asServiceRole.entities.UnlockRequest.create({
      token,
      target_type: 'download',
      target_label: String(body.label || 'Download').trim().slice(0, 140),
      download_url: url,
      settings_id: settings.id,
      telegram_user_id: 'web:' + crypto.randomUUID(),
      stage: 0,
      unlocked: false,
      delivered: false,
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });

    return Response.json({ ok: true, token });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}