import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';
import { ensureStreamLink, streamUrls, appBaseUrl, isVideoFile } from '../../shared/tglinks.ts';
import { getBridgeConfig, bridgeThumbUrl } from '../../shared/bridge.ts';

// Telegram channel files ko browser me stream karne ke liye:
// list → connected channels ke video files, play → chunked stream link (seek/resume support).

const VIDEO_QUERY = { media_type: { $regex: '^video' } };
const TTL = 10 * 60 * 1000;
const cache = { exp: 0, chats: [] };

const channelTitle = (id) => `Channel ${String(id).replace(/^-100/, '').slice(-4)}`;

// File name se quality (Video Information ka hissa)
const QUALITY_RE = /(2160p|1440p|1080p|720p|480p|360p|4k|uhd|fullhd)/i;
function qualityOf(name) {
  const hit = QUALITY_RE.exec(String(name || ''));
  if (!hit) return '';
  const label = hit[1].toUpperCase();
  return label === 'FULLHD' ? '1080P' : label;
}

async function connectedChats(base44, settings) {
  const named = new Map();
  for (const channel of settings?.channels || []) {
    if (channel?.id) named.set(String(channel.id), String(channel.title || channel.username || 'Telegram channel'));
  }
  if (settings?.channel_id) named.set(String(settings.channel_id), String(settings.channel_username || 'Telegram channel'));

  // Connected channels admin panel se aate hain — yeh fast path hai, koi aggregate nahi.
  if (named.size) return [...named].map(([id, title]) => ({ id, title, count: 0 }));

  if (cache.exp > Date.now()) return cache.chats;

  let rows = [];
  try {
    const result = await base44.asServiceRole.entities.FileIndex.aggregate({ query: VIDEO_QUERY, groupBy: 'chat_id' });
    rows = (result.rows || []).filter((row) => row.chat_id).sort((a, b) => b.count - a.count).slice(0, 12);
  } catch (error) {
    rows = [];
  }
  const chats = rows.map((row) => ({ id: String(row.chat_id), title: channelTitle(row.chat_id), count: row.count }));
  if (chats.length) {
    cache.chats = chats;
    cache.exp = Date.now() + TTL;
  }
  return chats;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'list');
    const settings = await getSettings(base44);
    const cfg = await getBridgeConfig(base44);
    const chats = await connectedChats(base44, settings);
    const titles = new Map(chats.map((row) => [row.id, row.title]));

    if (!chats.length) {
      return Response.json({
        ok: true,
        items: [],
        channels: [],
        next_cursor: null,
        message: 'No Telegram channel files are indexed yet. Connect a channel and import its files from the admin panel.',
      });
    }

    if (action === 'play') {
      const id = String(body.file_index_id || '').trim().slice(0, 60);
      if (!id) return Response.json({ error: 'file_required' }, { status: 400 });
      const file = await base44.asServiceRole.entities.FileIndex.get(id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!file || !titles.has(String(file.chat_id))) {
        return Response.json({ error: 'file_not_available', message: 'This file is not part of a connected Telegram channel.' }, { status: 404 });
      }
      const link = await ensureStreamLink(base44, settings, file);
      return Response.json({
        ok: true,
        id: file.id,
        file_name: file.file_name,
        size: Number(file.file_size) || 0,
        channel: titles.get(String(file.chat_id)),
        quality: qualityOf(file.file_name),
        thumb_url: await bridgeThumbUrl(cfg, file).catch(() => ''),
        is_video: isVideoFile(file.file_name, file.media_type),
        ...streamUrls(appBaseUrl(req), link.token),
      });
    }

    if (action !== 'list') return Response.json({ error: 'unknown_action' }, { status: 400 });

    const query = String(body.query || '').trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, ' ').replace(/\s+/g, ' ').trim();
    const chat = String(body.chat_id || '').trim();
    const filter: any = { chat_id: chat && titles.has(chat) ? chat : { $in: [...titles.keys()] }, ...VIDEO_QUERY };
    if (query) filter.file_name = { $regex: query, $options: 'i' };

    const limit = Math.min(Math.max(Number(body.limit) || 24, 1), 48);
    const cursor = String(body.cursor || '').trim();
    const page = await base44.asServiceRole.entities.FileIndex.filter(filter, { sort: '-created_date', limit, ...(cursor ? { cursor } : {}) });
    const seen = new Set();
    const items = (page.items || [])
      .filter((file) => isVideoFile(file.file_name, file.media_type))
      .filter((file) => {
        const key = String(file.file_name || '').toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((file) => ({
        id: file.id,
        file_name: file.file_name,
        size: Number(file.file_size) || 0,
        channel: titles.get(String(file.chat_id)) || 'Telegram channel',
        quality: qualityOf(file.file_name),
        chat_id: String(file.chat_id),
        message_id: Number(file.message_id),
      }));

    // Thumbnail (FrameGrabber ka web roop) — bridge se signed image URL
    const withThumbs = await Promise.all(
      items.map(async ({ chat_id, message_id, ...item }) => ({
        ...item,
        thumb_url: await bridgeThumbUrl(cfg, { chat_id, message_id }).catch(() => ''),
      })),
    );

    return Response.json({
      ok: true,
      items: withThumbs,
      channels: chats.map((row) => ({ id: row.id, title: row.title, count: row.count })),
      next_cursor: page.has_more ? page.next_cursor : null,
    });
  } catch (error) {
    return Response.json({ error: 'telegram_tv_error', message: error.message }, { status: 500 });
  }
}