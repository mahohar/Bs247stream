import { starterChannels } from './tvStarterChannels.ts';
import { checkTvMedia } from './tvHealth.ts';
import { isAllowedStreamUrl } from './tvproxy.ts';

const FREE_TV = 'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8';
const INDEX = 'https://iptv-org.github.io/iptv/';
export const CATEGORY_SOURCES = ['education', 'science', 'culture'];
const cache = new Map();
const TTL = 20 * 60 * 1000;
const adult = /(?:^|[\s;,])(?:xxx|adult|porn|18\+|playboy|hustler)(?:$|[\s;,])/i;
const priority = ['Kids', 'Family', 'Animation', 'Education', 'Movies', 'Entertainment', 'Comedy', 'Sports', 'News', 'Music', 'Documentary', 'Science', 'Cooking', 'Lifestyle', 'Travel', 'Culture', 'Religious', 'Business'];
const baseId = (id) => String(id || '').split('@')[0];
export const categories = (channel) => [...new Set(String(channel.group || 'General').split(';').map((g) => g.trim()).filter(Boolean))];

function parsePlaylist(text, provider, country = '') {
  const rows = [];
  let pending = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('#EXTINF')) {
      const attrs = Object.fromEntries([...line.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1].toLowerCase(), m[2]]));
      pending = { id: attrs['tvg-id'] || '', name: attrs['tvg-name'] || line.slice(line.lastIndexOf(',') + 1).trim(), logo: attrs['tvg-logo'] || '', group: provider === 'Free-TV' ? 'General' : attrs['group-title'] || 'General', country: String(attrs['tvg-country'] || country || baseId(attrs['tvg-id']).split('.').pop() || '').toLowerCase(), provider, mirrors: [] };
      if (adult.test(`${pending.name};${attrs['group-title'] || ''}`)) pending = null;
    } else if (/^#KODIPROP:.*(?:license|inputstream)/i.test(line)) {
      pending = null;
    } else if (line && !line.startsWith('#') && pending) {
      if (isAllowedStreamUrl(line) && !/\.mpd(?:\?|$)/i.test(line) && !/(?:youtube\.com|youtu\.be|twitch\.tv|dailymotion\.com)/i.test(new URL(line).hostname)) rows.push({ ...pending, url: line });
      pending = null;
    }
  }
  return rows;
}

async function loadPlaylist(url, provider, country = '') {
  const hit = cache.get(url);
  if (hit?.exp > Date.now()) return hit.data;
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`${provider} channel list is temporarily unavailable`);
  const text = await response.text();
  if (!text.trimStart().startsWith('#EXTM3U')) throw new Error(`${provider} did not return a channel list`);
  const data = parsePlaylist(text, provider, country);
  if (cache.size > 32) cache.clear();
  cache.set(url, { data, exp: Date.now() + TTL });
  return data;
}

function mergeChannels(rows) {
  const byKey = new Map();
  const byUrl = new Map();
  for (const row of rows) {
    const key = row.id || row.url;
    const existing = byUrl.get(row.url) || byKey.get(key);
    if (existing) {
      existing.group = [...new Set([...categories(existing), ...categories(row)])].join(';');
      if (existing.url !== row.url && !existing.mirrors.some((item) => item.url === row.url) && existing.mirrors.length < 4) existing.mirrors.push({ url: row.url });
      byUrl.set(row.url, existing);
    } else {
      const item = { ...row, mirrors: [] };
      byKey.set(key, item);
      byUrl.set(row.url, item);
    }
  }
  return [...byKey.values()];
}

export function groupCounts(list) {
  const counts = new Map();
  for (const channel of list) for (const name of categories(channel)) counts.set(name, (counts.get(name) || 0) + 1);
  const rank = (name) => priority.includes(name) ? priority.indexOf(name) : priority.length;
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}

let checkedCache = null;
async function checkedPicks() {
  if (checkedCache?.exp > Date.now()) return checkedCache.promise;
  const promise = (async () => {
    const list = [];
    // Six open outbound requests at most, including segment checks.
    for (let offset = 0; offset < starterChannels.length; offset += 6) {
      const batch = await Promise.all(starterChannels.slice(offset, offset + 6).map(checkTvMedia));
      list.push(...batch.filter(Boolean));
    }
    return { list, groups: groupCounts(list), sourceLabel: 'Checked picks', checkedAt: new Date().toISOString(), sourceWarnings: [], checkedCandidates: starterChannels.length };
  })();
  checkedCache = { promise, exp: Date.now() + 5 * 60 * 1000 };
  return promise;
}

export async function getTvCatalog(source) {
  if (source === 'recommended') return checkedPicks();
  const category = CATEGORY_SOURCES.includes(source);
  const worldwide = source === 'world' || source === 'free-tv';
  const iptvUrl = category ? `${INDEX}categories/${source}.m3u` : worldwide ? `${INDEX}index.m3u` : `${INDEX}countries/${source}.m3u`;
  const feeds = await Promise.allSettled([loadPlaylist(iptvUrl, 'iptv-org', worldwide ? '' : source), loadPlaylist(FREE_TV, 'Free-TV')]);
  const primary = feeds[0].status === 'fulfilled' ? feeds[0].value : [];
  const extra = feeds[1].status === 'fulfilled' ? feeds[1].value : [];
  if (source === 'free-tv' && feeds[1].status === 'rejected') throw feeds[1].reason;
  if (!primary.length && !extra.length) throw new Error('Channel lists are temporarily unavailable');
  const byId = new Map();
  const byUrl = new Map();
  for (const row of primary) {
    if (!byId.has(baseId(row.id))) byId.set(baseId(row.id), row);
    byUrl.set(row.url, row);
  }
  const enriched = extra.filter((row) => worldwide || row.country === source).map((row) => {
    const metadata = byUrl.get(row.url) || byId.get(baseId(row.id));
    return { ...row, id: metadata?.id || row.id, group: metadata?.group || row.group, logo: row.logo || metadata?.logo || '' };
  });
  const list = mergeChannels(source === 'free-tv' ? enriched : [...primary, ...enriched]);
  const sourceWarnings = feeds.flatMap((feed, index) => feed.status === 'rejected' ? [`${index === 0 ? 'iptv-org' : 'Free-TV'} is temporarily unavailable.`] : []);
  const sourceLabel = source === 'free-tv' ? 'Free-TV worldwide' : category ? `iptv-org ${source}` : 'iptv-org + Free-TV';
  return { list, groups: groupCounts(list), sourceLabel, sourceWarnings };
}