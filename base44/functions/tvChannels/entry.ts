import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { signStreamUrl, baseFromRequest } from '../../shared/tvproxy.ts';

// Live TV channels — iptv-org ke GitHub Pages playlists se (public, free-to-air streams).
// India playlist: countries/in.m3u · Worldwide: index.m3u · koi bhi country code.

const CACHE = new Map();
const TTL = 20 * 60 * 1000;
const MAX_CACHE = 12;

function parseAttrs(line) {
  const out = {};
  const re = /([a-zA-Z0-9-]+)="([^"]*)"/g;
  let m;
  while ((m = re.exec(line))) out[m[1].toLowerCase()] = m[2];
  return out;
}

function parseM3u(text) {
  const lines = String(text || '').split(/\r?\n/);
  const list = [];
  const seen = new Set();
  let pending = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      const a = parseAttrs(line);
      const name = line.slice(line.lastIndexOf(',') + 1).trim();
      pending = {
        name: name || a['tvg-name'] || 'Channel',
        logo: a['tvg-logo'] || '',
        group: a['group-title'] || '',
        id: a['tvg-id'] || '',
      };
      continue;
    }
    if (line.startsWith('#')) continue;
    if (!pending) continue;
    if (!/^https?:\/\//i.test(line)) { pending = null; continue; }
    if (/\.mpd(\?|$)/i.test(line)) { pending = null; continue; }
    if (seen.has(line)) { pending = null; continue; }
    seen.add(line);
    list.push({ ...pending, url: line });
    pending = null;
  }
  return list;
}

function groupCounts(list) {
  const map = new Map();
  list.forEach((c) => {
    const g = c.group || 'General';
    map.set(g, (map.get(g) || 0) + 1);
  });
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18)
    .map(([name, count]) => ({ name, count }));
}

// iptv-org ke saare streams (channel id → mirror URLs). Ek channel ke kai public
// streams hote hain, isliye dead link par browser agla mirror khud try kar sakta hai.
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

async function loadSource(source) {
  const hit = CACHE.get(source);
  if (hit && hit.exp > Date.now()) return hit.data;

  const url = source === 'world'
    ? 'https://iptv-org.github.io/iptv/index.m3u'
    : `https://iptv-org.github.io/iptv/countries/${source}.m3u`;

  const res = await fetch(url, {
    headers: { 'User-Agent': 'bs247-iptv/1.0' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) {
    const err = new Error(res.status === 404 ? 'country_not_found' : `source_${res.status}`);
    err.status = res.status === 404 ? 404 : 502;
    throw err;
  }
  const list = parseM3u(await res.text());
  const data = { list, groups: groupCounts(list), playlistUrl: url };
  if (CACHE.size >= MAX_CACHE) CACHE.clear();
  CACHE.set(source, { data, exp: Date.now() + TTL });
  return data;
}

export default async function (req) {
  try {
    const body = req.method === 'GET'
      ? Object.fromEntries(new URL(req.url).searchParams.entries())
      : await req.json().catch(() => ({}));

    const source = String(body.source || 'in').toLowerCase().replace(/[^a-z]/g, '').slice(0, 2) || 'in';
    const q = String(body.q || '').trim().toLowerCase().slice(0, 60);
    const group = String(body.group || '').trim().toLowerCase();
    const offset = Math.max(0, Number(body.offset) || 0);
    const limit = Math.max(1, Math.min(Number(body.limit) || 60, 120));

    const data = await loadSource(source === 'wo' ? 'world' : source);
    let list = data.list;
    if (group) list = list.filter((c) => (c.group || 'General').toLowerCase() === group);
    if (q) list = list.filter((c) => c.name.toLowerCase().includes(q) || (c.group || '').toLowerCase().includes(q));

    // Browser playback ke liye har channel ka signed proxy URL (CORS + https fix)
    const base44 = createClientFromRequest(req);
    const settingsPage = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
    const s = settingsPage.items?.[0] || {};
    const key = String(s.webhook_secret || s.import_key || 'tv-proxy-fallback-key').trim();
    const proxyBase = baseFromRequest(req);
    const streams = await loadStreams();
    const signed = async (u) =>
      `${proxyBase}/functions/tvProxy?u=${encodeURIComponent(u)}&s=${await signStreamUrl(u, key)}`;

    const channels = await Promise.all(
      list.slice(offset, offset + limit).map(async ({ id, ...rest }) => {
        // tvg-id me "@SD"/"@HD" suffix hota hai, streams.json me base id — dono se mirror lo
        const baseId = String(id || '').split('@')[0];
        const alt = [...new Set([...(streams.get(id) || []), ...(streams.get(baseId) || [])])]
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
      playlistUrl: data.playlistUrl,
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