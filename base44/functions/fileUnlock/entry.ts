import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';

// Site se unlock shuru karta hai — record bilkul bot wala hi banta hai
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const fileId = String(body.file_index_id || '').trim();
    if (!fileId) return Response.json({ error: 'missing_file' }, { status: 400 });

    const settings = await getSettings(base44);
    if (!settings) return Response.json({ error: 'not_configured' }, { status: 400 });

    const file = await base44.asServiceRole.entities.FileIndex.get(fileId)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!file) return Response.json({ error: 'not_found' }, { status: 404 });

    const token = crypto.randomUUID();
    await base44.asServiceRole.entities.UnlockRequest.create({
      token,
      target_type: 'file',
      target_label: String(file.file_name || ''),
      settings_id: settings.id,
      // Web visitor pehli baar bot link kholte hi claim kar leta hai (token hi secret hai)
      telegram_user_id: 'web:' + crypto.randomUUID(),
      file_index_id: file.id,
      chat_id: String(file.chat_id || ''),
      message_id: Number(file.message_id) || 0,
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      unlocked: false,
      delivered: false,
      stage: 0,
      clicked_indexes: [],
    });

    return Response.json({ ok: true, token, bot_username: settings.bot_username || '' });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}