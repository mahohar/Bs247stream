import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';
import { isVideoFile, appBaseUrl, streamUrls } from '../../shared/tglinks.ts';

// VOD playlist (M3U) — indexed library ko IPTV/VLC/TiviMate compatible playlist me deta hai.
// Access key = BotSettings.import_key (ya webhook_secret), taaki sirf owner hi playlist khole
// aur Adsterra unlock flow bypass na ho.

const LINK_DAYS = 7;

function cleanName(name) {
  return String(name || '')
    .replace(/\.[a-z0-9]{2,4}$/i, '')
    .replace(/[._]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function attr(value) {
  return String(value || '').replace(/["\n\r]/g, ' ');
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const url = new URL(req.url);
    const body = req.method === 'GET' ? {} : await req.json().catch(() => ({}));

    const key = String(url.searchParams.get('key') || body.key || '').trim();
    const settings = await getSettings(base44);
    if (!settings) return Response.json({ error: 'not_configured' }, { status: 400 });

    const validKeys = [settings.import_key, settings.webhook_secret]
      .map((v) => String(v || '').trim())
      .filter(Boolean);
    if (!key || !validKeys.includes(key)) {
      return Response.json({ error: 'forbidden', message: 'Add your import key as ?key= to access the playlist.' }, { status: 403 });
    }

    const requested = Number(url.searchParams.get('limit') || body.limit) || 300;
    const limit = Math.max(1, Math.min(requested, 500));

    const page = await base44.asServiceRole.entities.FileIndex.filter({}, { sort: '-created_date', limit: limit * 3 });
    const files = (page.items || []).filter((f) => isVideoFile(f.file_name, f.media_type)).slice(0, limit);

    const linksPage = await base44.asServiceRole.entities.StreamLink.filter({}, { sort: '-created_date', limit: 800 });
    const tokenByFile = new Map();
    (linksPage.items || []).forEach((l) => {
      if (!l || !l.file_index_id || !l.token) return;
      if (l.expires_at && new Date(l.expires_at) < new Date()) return;
      if (!tokenByFile.has(l.file_index_id)) tokenByFile.set(l.file_index_id, l.token);
    });

    const missing = files.filter((f) => !tokenByFile.has(f.id));
    if (missing.length) {
      const expiresAt = new Date(Date.now() + LINK_DAYS * 24 * 60 * 60 * 1000).toISOString();
      const created = await base44.asServiceRole.entities.StreamLink.bulkCreate(
        missing.map((f) => ({
          token: crypto.randomUUID().replace(/-/g, ''),
          settings_id: f.settings_id || settings.id || '',
          file_index_id: f.id || '',
          file_name: String(f.file_name || ''),
          chat_id: String(f.chat_id || ''),
          message_id: Number(f.message_id) || 0,
          mime_type: String(f.media_type || ''),
          is_video: true,
          expires_at: expiresAt,
          plays: 0,
        }))
      );
      (created || []).forEach((l) => {
        if (l && l.file_index_id && l.token) tokenByFile.set(l.file_index_id, l.token);
      });
    }

    const base = appBaseUrl(req);
    const lines = ['#EXTM3U', '#PLAYLIST:bs247 library'];
    let added = 0;
    files.forEach((f) => {
      const token = tokenByFile.get(f.id);
      if (!token) return;
      const name = cleanName(f.file_name) || 'Untitled';
      const isEpisode = /\bs\d{1,2}\b/i.test(name) && /\be\d{1,3}\b/i.test(name);
      const group = isEpisode ? 'Series' : 'Movies';
      lines.push(`#EXTINF:-1 tvg-name="${attr(name)}" group-title="${group}",${name}`);
      lines.push(streamUrls(base, token).stream_url);
      added += 1;
    });

    if (!added) {
      return Response.json({ error: 'empty', message: 'No playable video files in the index yet.' }, { status: 404 });
    }

    return new Response(lines.join('\n') + '\n', {
      status: 200,
      headers: {
        'Content-Type': 'audio/x-mpegurl; charset=utf-8',
        'Content-Disposition': 'inline; filename="bs247-playlist.m3u"',
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return Response.json({ error: error.code || 'playlist_error', message: error.message }, { status: error.status || 500 });
  }
}