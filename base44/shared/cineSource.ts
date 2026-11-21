import { load } from 'npm:cheerio@1.0.0';

export const CINE_ORIGIN = 'https://dtka3v.movielinkbd.at';
export const titlePath = /^\/(movie|series|drama|anime)\/[a-zA-Z0-9_-]{1,180}$/;

// The source rotates its own subdomain (dtka3v…, 7x3xws…). Every movielinkbd.*
// host serves the same catalog, so the family, not one host, is the allowed set.
const CATALOG_HOST = /(^|\.)movielinkbd\.[a-z]{2,8}$/i;
let activeOrigin = CINE_ORIGIN;

const cache = new Map();
const text = value => String(value || '').replace(/\s+/g, ' ').trim();

export const absoluteUrl = (value, base = activeOrigin) => {
  try { const u = new URL(value, base); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; }
};

export const isCatalogUrl = value => {
  const url = absoluteUrl(value);
  return !!url && CATALOG_HOST.test(new URL(url).hostname);
};

// Follows the source's own moves (subdomain rotation) and keeps the working
// origin for later requests. A redirect anywhere else is refused.
async function fetchPage(path) {
  let unsupported = false;
  let lastError;
  for (const seed of [activeOrigin, CINE_ORIGIN]) {
    try {
      let url = new URL(path, seed).href;
      let response;
      for (let step = 0; step < 5; step++) {
        response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
        if (![301, 302, 303, 307, 308].includes(response.status)) break;
        const target = absoluteUrl(response.headers.get('location'), url);
        if (!target || !CATALOG_HOST.test(new URL(target).hostname)) { unsupported = true; break; }
        url = target;
      }
      if (unsupported) break;
      if (!response.ok) throw new Error(`The original source returned HTTP ${response.status}.`);
      activeOrigin = new URL(url).origin;
      return { response, origin: activeOrigin };
    } catch (error) {
      lastError = error;
      activeOrigin = CINE_ORIGIN;
    }
  }
  if (unsupported) throw new Error('The original source redirected outside its own catalog.');
  throw lastError || new Error('The original source is unreachable.');
}

export async function sourcePage(path) {
  const hit = cache.get(path);
  if (hit && hit.expires > Date.now()) return hit.value;
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Invalid source path.');
  const { response, origin } = await fetchPage(path);
  const html = await response.text();
  if (html.length > 2000000) throw new Error('The source page is too large.');
  const value = { html, $: load(html), base: origin };
  if (cache.size >= 40) cache.delete(cache.keys().next().value);
  cache.set(path, { value, expires: Date.now() + 120000 });
  return value;
}

// The source ships this link decoder to every visitor in its public page.
export function downloadHref(anchor, html) {
  const encoded = anchor.attr('data-dl');
  if (encoded && encoded.length <= 12000) {
    let x = parseInt(anchor.attr('data-ds') || '0', 16) >>> 0;
    const rounds = Math.min(1000, Math.max(0, Number(anchor.attr('data-dr')) || 0));
    for (let i = 0; i < rounds; i++) x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    const raw = atob(encoded); let url = '';
    for (let i = 0; i < raw.length; i++) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; url += String.fromCharCode(raw.charCodeAt(i) ^ ((x >>> 16) & 255)); }
    return absoluteUrl(url);
  }
  const g = anchor.attr('data-g');
  const key = html.match(/var K="([a-zA-Z0-9]{16,80})"/)?.[1];
  if (g && key && g.length <= 12000) {
    let b = g.replace(/-/g, '+').replace(/_/g, '/'); b += '='.repeat((4 - b.length % 4) % 4);
    const raw = atob(b); let url = '';
    for (let i = 0; i < raw.length; i++) url += String.fromCharCode(raw.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    return absoluteUrl(url);
  }
  const href = anchor.attr('href');
  return href && !href.startsWith('#') ? absoluteUrl(href) : '';
}

export async function catalog({ query = '', category = 'all', page = 1 }) {
  const filters = { all: '', movies: '/type/movies', series: '/type/series', anime: '/genre/animation', hindi: '/language/hindi', english: '/language/english', dual: '/language/dual-audio' };
  const route = query ? `/search?q=${encodeURIComponent(query)}${page > 1 ? `&page=${page}` : ''}` : `${filters[category]}${page > 1 ? `/page/${page}` : ''}` || '/';
  const { $, base } = await sourcePage(route);
  const items = []; const seen = new Set();
  $('a[href]').each((_i, element) => {
    const a = $(element); const href = absoluteUrl(a.attr('href'), base); const image = a.find('img').first();
    if (!href || !image.length) return;
    const path = new URL(href).pathname;
    if (!isCatalogUrl(href) || !titlePath.test(path) || seen.has(path)) return;
    const title = text(image.attr('alt') || image.attr('title') || a.text());
    if (!title) return;
    seen.add(path);
    items.push({ path, title, poster_url: absoluteUrl(image.attr('data-src') || image.attr('src'), base), year: title.match(/\((\d{4})\)/)?.[1] || '', kind: path.split('/')[1] });
  });
  return { source: 'MovieLinkBD', items: items.slice(0, 60), page, has_more: $('a[aria-label="Next page"]').length > 0 || $('a[href]').toArray().some(a => { const href = $(a).attr('href') || ''; return href.includes(`/page/${page + 1}`) || new RegExp(`[?&]page=${page + 1}(?:&|$)`).test(href); }) };
}

export async function details(path) {
  const { $, html, base } = await sourcePage(path);
  const files = []; const seen = new Set();
  $('.mlbd-download-button-wrap a, #mlbdEpisodeDownloadGrid a[data-dl], #mlbdEpisodeDownloadGrid a.mlbd-episode-download-btn').each((_i, element) => {
    const a = $(element); const url = downloadHref(a, html);
    if (!url || seen.has(url)) return;
    seen.add(url); const episode = a.closest('.ep-card'); const label = text(a.find('.btn-text').text() || a.text());
    const season = text(episode.attr('data-season-number')); const number = text(episode.attr('data-episode-number'));
    files.push({ index: files.length, url, label, quality: label.match(/\d{3,4}p|4k/i)?.[0] || 'Original', size: label.match(/[\d.]+\s*(?:GB|MB|TB)/i)?.[0] || '', season, episode: number, group: episode.length ? `${season || '1'}:${number || files.length}` : 'full', episode_title: text(episode.find('.mlbd-episode-title').text()) });
  });
  const groups = [];
  for (const file of files) {
    let group = groups.find(g => g.id === file.group);
    if (!group) { group = { id: file.group, label: file.group === 'full' ? (path.startsWith('/movie/') ? 'Movie' : 'Complete season / series') : `Season ${file.season || 1} · ${file.episode_title || `Episode ${file.episode}`}`, files: [] }; groups.push(group); }
    group.files.push(file);
  }
  const poster = $('.image-container-view img, .movie-card-view img').first();
  return { path, title: text($('h1').first().text()) || path.split('/').pop(), poster_url: absoluteUrl(poster.attr('data-src') || poster.attr('src'), base), overview: text($('.story-text').first().text()), metadata: $('.info-line').toArray().map(el => text($(el).text()).replace(/^[^a-zA-Z0-9]+/, '')).slice(0, 8), files, groups, source_url: `${base}${path}` };
}

export async function fileServers(file) {
  if (!isCatalogUrl(file.url)) return [{ id: 'original', label: 'Original file host', url: file.url }];
  const path = new URL(file.url).pathname;
  if (!/^\/file\/[a-zA-Z0-9_.-]{1,12000}$/.test(path)) return [{ id: 'original', label: 'Original file host', url: file.url }];
  const { $, html } = await sourcePage(path); const servers = []; const seen = new Set();
  $('a.dlh-arow, a.dlh-cta, a.fsl-download, a.gpx-btn, .gdl-action-wrap a, a[data-host]').each((_i, el) => {
    const a = $(el); const url = downloadHref(a, html); if (!url || seen.has(url)) return;
    seen.add(url); const id = a.attr('data-host') || `host-${servers.length}`;
    const label = text(a.attr('data-btn') || a.find('b').first().text() || a.text()).replace(/[^\x20-\x7e]/g, '').trim() || id;
    servers.push({ id, label, url, source_url: new URL(url).pathname.startsWith('/go/') ? file.url : url });
  });
  return servers.length ? servers.slice(0, 12) : [{ id: 'original', label: 'Original file host', url: file.url }];
}

export async function resolveServer(server) {
  let url = server.url; const sourceUrl = server.source_url || url;
  for (let step = 0; step < 3 && isCatalogUrl(url); step++) {
    const path = new URL(url).pathname;
    // /go links need the visitor's source-site session. Do not invent that session.
    if (!path.startsWith('/file/')) return { kind: 'external', source_url: sourceUrl, message: 'This host requires its own source-site session. Open the original host to continue.' };
    const { $, html } = await sourcePage(path);
    const anchor = $('a.fsl-download, a.dlh-cta, a.gpx-btn, video source, video[src]').first();
    const next = anchor.is('video, source') ? absoluteUrl(anchor.attr('src')) : downloadHref(anchor, html);
    if (!next || next === url) return { kind: 'external', source_url: sourceUrl, message: 'The source did not publish a direct video link for this host.' };
    url = next;
  }
  const host = new URL(url).hostname;
  const mediaHost = host === 'fsl.movielink.tv' || /(^|\.)googleusercontent\.com$/.test(host) || /(^|\.)fsldownload\.com$/.test(host) || /(^|\.)archive\.org$/.test(host);
  if (!mediaHost) return { kind: 'external', source_url: sourceUrl, message: 'This file is served through the original host page.' };
  const response = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(15000) });
  const mime = response.headers.get('content-type') || '';
  if (response.ok && (/^video\//i.test(mime) || /mpegurl/i.test(mime) || (/octet-stream/i.test(mime) && /\.(mp4|mkv|webm)(?:\?|$)/i.test(url)))) return { kind: 'video', url, download_url: url, source_url: sourceUrl, format: /mpegurl/i.test(mime) || /\.m3u8(?:\?|$)/i.test(url) ? 'hls' : 'native', mime };
  return { kind: 'external', source_url: sourceUrl, message: `This host did not return a directly playable video${response.ok ? '.' : ` (HTTP ${response.status}).`}` };
}