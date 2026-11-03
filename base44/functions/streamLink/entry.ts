import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';
import { getBridgeConfig, streamConfigured } from '../../shared/bridge.ts';
import { createStreamLink, streamUrls, appBaseUrl, isVideoFile } from '../../shared/tglinks.ts';

// action=create → admin kisi indexed file ka stream/download link banata hai
// action=resolve → public page token se file info aur links leta hai
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'resolve');

    if (action === 'create') {
      const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
      if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
      if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

      const fileId = String(body.file_index_id || '').trim();
      if (!fileId) return Response.json({ error: 'file_index_id_required' }, { status: 400 });

      const file = await base44.asServiceRole.entities.FileIndex
        .get(fileId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!file) return Response.json({ error: 'file_not_found' }, { status: 404 });

      const settings = await getSettings(base44);
      const link = await createStreamLink(base44, settings, file);
      const cfg = await getBridgeConfig(base44);

      return Response.json({
        ok: true,
        file_name: file.file_name,
        is_video: isVideoFile(file.file_name, file.media_type),
        bridge_ready: streamConfigured(cfg),
        expires_at: link.expires_at,
        ...streamUrls(appBaseUrl(req), link.token),
      });
    }

    const token = String(body.token || '').trim();
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

    const page = await base44.asServiceRole.entities.StreamLink.filter({ token }, { limit: 1 });
    const link = page.items[0];
    if (!link) return Response.json({ error: 'invalid_token' }, { status: 404 });

    const cfg = await getBridgeConfig(base44);
    return Response.json({
      ok: true,
      file_name: link.file_name,
      is_video: !!link.is_video,
      bridge_ready: streamConfigured(cfg),
      expires_at: link.expires_at,
      expired: link.expires_at ? new Date(link.expires_at) < new Date() : false,
      ...streamUrls(appBaseUrl(req), link.token),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}