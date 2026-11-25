import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { signStreamUrl, baseFromRequest } from '../../shared/tvproxy.ts';
import { getTvCatalog, categories, CATEGORY_SOURCES } from '../../shared/tvCatalog.ts';

const TTL = 20 * 60 * 1000;
const STREAMS_CACHE = { data: null, exp: 0 };

async function loadStreams() {
  if (STREAMS_CACHE.data && STREAMS_CACHE.exp > Date.now()) return STREAMS_CACHE.data;
  const map = new Map();
  try {
    const res = await fetch('https://iptv-org.github.io/api/streams.json', {
      headers: { 'User-Agent': 'bs247-iptv/1.0' },
      signal: AbortSignal.timeout(25000),
    });
    if (res.ok) {
      const rows = await res.json();
      for (const s of rows) {
        const id = String(s.channel || '');
        const url = String(s.url || '');
        if (!id || !/^https?:\/\//i.test(url) || /\.mpd(\?|$)/i.test(url)) continue;
        const arr = map.get(id) || [];
        if (arr.length < 6 && !arr.includes(url)) arr.push(url);
        map.set(id, arr);
      }
    }
  } catch {
    /* mirrors are optional */
  }
  STREAMS_CACHE.data = map;
  STREAMS_CACHE.exp = Date.now() + TTL;
  return map;
}



export default async function (req) {
  try {
    const body = req.method === 'GET'
      ? Object.fromEntries(new URL(req.url).searchParams.entries())
      : await req.json().catch(() => ({}));

    const source = String(body.source || 'recommended').toLowerCase();
    if (!['recommended', 'free-tv', 'world', ...CATEGORY_SOURCES].includes(source) && !/^[a-z]{2}$/.test(source)) {
      return Response.json({ error: 'invalid_source' }, { status: 400 });
    }
    const q = String(body.q || '').trim().toLowerCase().slice(0, 60);
    const group = String(body.group || '').trim().toLowerCase();
    const offset = Math.max(0, Number(body.offset) || 0);
    const limit = Math.max(1, Math.min(Number(body.limit) || 60, 120));

    const data = await getTvCatalog(source);
    let list = data.list;
    if (group) list = list.filter((c) => categories(c).some((name) => name.toLowerCase() === group));
    if (q) list = list.filter((c) => c.name.toLowerCase().includes(q) || (c.group || '').toLowerCase().includes(q));
    const playlistParams = new URLSearchParams({ source, format: 'm3u', ...(group ? { group } : {}), ...(q ? { q } : {}) });
    const playlistUrl = `${baseFromRequest(req)}/functions/tvChannels?${playlistParams}`;
    if (req.method === 'GET' && body.format === 'm3u') {
      const playlist = ['#EXTM3U', ...list.map((c) => `#EXTINF:-1 tvg-id="${String(c.id).replace(/["\r\n]/g, '')}" tvg-logo="${String(c.logo || '').replace(/["\r\n]/g, '')}" group-title="${c.group}",${c.name}\n${c.url}`)].join('\n');
      return new Response(playlist, { headers: { 'Content-Type': 'audio/x-mpegurl; charset=utf-8', 'Access-Control-Allow-Origin': '*' } });
    }

    // Browser playback ke liye har channel ka signed proxy URL (CORS + https fix)
    const base44 = createClientFromRequest(req);
    const settingsPage = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
    const s = settingsPage.items?.[0] || {};
    const key = String(s.webhook_secret || s.import_key || 'tv-proxy-fallback-key').trim();
    const proxyBase = baseFromRequest(req);
    const streams = source === 'recommended' ? new Map() : await loadStreams();
    const signed = async (u) =>
      `${proxyBase}/functions/tvProxy?u=${encodeURIComponent(u)}&s=${await signStreamUrl(u, key)}`;

    const channels = await Promise.all(
      list.slice(offset, offset + limit).map(async ({ id, mirrors: catalogMirrors = [], ...rest }) => {
        // tvg-id me "@SD"/"@HD" suffix hota hai, streams.json me base id — dono se mirror lo
        const baseId = String(id || '').split('@')[0];
        const alt = [...new Set([...catalogMirrors.map((m) => m.url), ...(streams.get(id) || []), ...(streams.get(baseId) || [])])]
          .filter((u) => u !== rest.url)
          .slice(0, 4);
        const mirrors = await Promise.all(alt.map(async (u) => ({ url: u, proxyUrl: await signed(u) })));
        return {
          id: id || rest.url,
          ...rest,
          proxyUrl: await signed(rest.url),
          mirrors,
        };
      })
    );

    return Response.json({
      source,
      playlistUrl,
      sourceLabel: data.sourceLabel,
      sourceWarnings: data.sourceWarnings,
      checkedAt: data.checkedAt || null,
      checkedCandidates: data.checkedCandidates || null,
      total: list.length,
      sourceTotal: data.list.length,
      groups: data.groups,
      channels,
    }, { headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });
  } catch (error) {
    return Response.json(
      { error: error.code || error.message || 'tv_error', message: error.message },
      { status: error.status || 500, headers: { 'Access-Control-Allow-Origin': '*' } }
    );
  }
}