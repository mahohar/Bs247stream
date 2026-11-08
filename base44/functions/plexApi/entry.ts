import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// ElitePlex multi-provider gateway: MovieBox, HindiAnime, 4KHDHub, Dramachi,
// HentaiCity, IPTV + tools. Har provider ka response yahan normalize hota hai.
const BASE = 'https://eliteplex-api.vercel.app';
const ID_RE = /^\d{6,25}$/;

async function upstream(path, ms = 25000) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(ms),
  });
  if (!res.ok) throw new Error(`Source responded ${res.status}`);
  const json = await res.json();
  if (json?.ok === false) throw new Error(json.error || 'Source error');
  return json?.data ?? json;
}

const img = (v) => (typeof v === 'string' ? v : v?.url || '');
const num = (v) => Number(v) || 0;
const slugOf = (link) => String(link || '').replace(/\/+$/, '').split('/').pop() || '';
const clean = (t) =>
  String(t || 'More')
    .replace(/[^\x20-\x7E]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'More';

/* ---------------- MovieBox (mb) ---------------- */
function mbItem(s, adult = false, defaultType) {
  if (!s || typeof s !== 'object') return null;
  const id = s.subjectId || s.id;
  const title = s.title || s.name || s.content;
  if (!id || !title) return null;
  const kind = Number(s.subjectType ?? s.type);
  const isSeries = kind === 2 || (kind !== 1 && defaultType === 'series');
  const item = {
    provider: 'mb',
    id: String(id),
    key: `mb:${id}`,
    title: String(title),
    cover: img(s.cover) || img(s.poster) || img(s.stills) || img(s.thumbnail) || '',
    year: String(s.releaseDate || s.year || '').slice(0, 4),
    rating: num(s.imdbRate ?? s.imdbRatingValue ?? s.imdbRating ?? s.rating),
    genre: typeof s.genre === 'string' ? s.genre : '',
    type: isSeries ? 'series' : 'movie',
    meta: isSeries ? 'Series' : 'Movie',
  };
  if (adult) item.adult = true;
  return item;
}

function feedList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.shelves?.[0]?.raw?.items)) return data.shelves[0].raw.items;
  return [];
}

function mbFeed(data, adult = false, defaultType) {
  const list = feedList(data);
  const rows = [];
  const hero = [];
  const flat = [];
  const seen = new Set();

  const push = (title, subjects) => {
    const items = (subjects || []).map((s) => mbItem(s, adult, defaultType)).filter(Boolean).filter((i) => {
      if (seen.has(i.id)) return false;
      seen.add(i.id);
      return true;
    });
    if (!items.length) return;
    flat.push(...items);
    const key = clean(title).toLowerCase();
    const row = rows.find((r) => r.id === key);
    if (row) {
      for (const it of items) if (row.items.length < 24) row.items.push(it);
      return;
    }
    rows.push({ id: key, title: clean(title), items: items.slice(0, 24) });
  };

  for (const block of list) {
    if (!block || typeof block !== 'object') continue;
    if (block.type === 'RANKING_LIST_MULTI_TAB') {
      for (const sub of block.rankingListData?.items || []) push(sub.title, sub.subjects);
    } else if (block.type === 'APPOINTMENT_LIST') {
      push('Coming soon', block.subjects);
    } else if (Array.isArray(block.customData?.items) && block.customData.items.length) {
      push(block.title, block.customData.items.map((it) => it?.subject || it));
    } else if (Array.isArray(block.subjects) && block.subjects.length) {
      push(block.title, block.subjects);
    }
  }

  // Featured — banner blocks ke subjects sabse pehle
  const bannerBlocks = list.filter((b) => b?.type === 'BANNER');
  for (const b of bannerBlocks) {
    for (const slide of b.banner?.banners || []) {
      const id = String(slide.deepLink || '').match(/(\d{6,25})/)?.[1];
      const hit = id && flat.find((i) => i.id === id);
      if (hit && !hero.some((h) => h.id === hit.id)) hero.push(hit);
      if (hero.length >= 8) break;
    }
  }
  for (const item of flat) {
    if (hero.length >= 8) break;
    if (!hero.some((h) => h.id === item.id)) hero.push(item);
  }

  const hasMore = Boolean(data?.pager?.hasMore) || (!rows.length ? false : true);
  return { hero, rows: rows.filter((r) => r.title !== 'Coming soon'), items: flat, hasMore };
}

function mbSearchList(data, adult = false) {
  return (data?.items || []).map((s) => mbItem(s, adult)).filter(Boolean);
}

/* ---------------- HindiAnime (ha) ---------------- */
function animeItem(x, kind) {
  if (!x || typeof x !== 'object') return null;
  const title = x.title || x.name;
  if (!title) return null;
  const link = x.link || x.url || '';
  const id = x.id || (link ? slugOf(link) : '');
  if (!id) return null;
  const type = String(x.type || x.kind || kind || '').toLowerCase();
  return {
    provider: 'an',
    id: String(id),
    key: `an:${id}`,
    title: String(title),
    cover: img(x.poster) || img(x.image) || img(x.thumbnail) || img(x.cover) || '',
    backdrop: img(x.banner) || img(x.backdrop) || '',
    year: String(x.year || '').slice(0, 4),
    rating: num(x.rating ?? x.score),
    genre: Array.isArray(x.genres) ? x.genres.join(', ') : x.genre || '',
    type: type.includes('movie') ? 'movie' : 'series',
    meta: x.meta || (type.includes('movie') ? 'Movie' : 'Series'),
    episodes: num(x.episode ?? x.episodes),
  };
}

function animeHome(home, hero, top10) {
  const rows = [];
  const add = (id, title, list, kind) => {
    const items = (list || []).map((x) => animeItem(x, kind)).filter(Boolean);
    if (items.length) rows.push({ id, title, items });
  };
  add('latest-episodes', 'Latest episodes', home.latestEpisodes, 'series');
  add('latest-movies', 'Anime movies', home.latestMovies, 'movie');
  add('top-airing', 'Top airing', home.topAiring, 'series');
  add('most-popular', 'Most popular', home.mostPopular, 'series');
  add('completed', 'Completed series', home.completedSeries, 'series');
  add('upcoming', 'Upcoming', home.upcoming, 'series');

  const heroItems = (hero?.hero || []).map((x) => animeItem(x, x.type)).filter(Boolean);
  const fallback = rows.flatMap((r) => r.items).filter((i) => i.backdrop || i.cover);
  const featured = heroItems.length ? heroItems : fallback.slice(0, 6);

  return {
    hero: featured.slice(0, 8),
    rows,
    trending: (top10?.trending || []).slice(0, 14),
    popular: (top10?.popular || []).slice(0, 14),
    genres: (home.genres || []).slice(0, 16).map((g: any) => ({ name: g.name, value: g.value })),
  };
}

/* ---------------- 4KHDHub (fk) ---------------- */
function fkItem(x) {
  if (!x || !x.title) return null;
  const id = String(x.id || x.url || '');
  if (!id) return null;
  return {
    provider: 'fk',
    id,
    key: `fk:${id}`,
    title: String(x.title),
    cover: x.poster || '',
    year: String(x.year || '').slice(0, 4),
    rating: 0,
    genre: x.meta || '',
    type: x.type === 'series' ? 'series' : 'movie',
    meta: /4k|2160|uhd/i.test(`${x.meta || ''} ${x.title || ''}`) ? '4K UHD' : x.meta || '',
  };
}

/* ---------------- Dramachi (dr) ---------------- */
function drItem(x) {
  if (!x || !x.id || !x.title) return null;
  return {
    provider: 'dr',
    id: String(x.id),
    key: `dr:${x.id}`,
    title: String(x.title),
    cover: x.poster || '',
    year: String(x.year || '').slice(0, 4),
    rating: 0,
    genre: x.category || '',
    type: /series/i.test(x.content || '') ? 'series' : 'movie',
    meta: x.views ? `${x.views} views` : '',
  };
}

/* ---------------- HentaiCity (hc) ---------------- */
function hcItem(x) {
  if (!x || typeof x !== 'object') return null;
  const folder = x.folder || x.streams?.folder;
  const vid = x.numeric_id || x.video_id || x.streams?.video_id;
  if (!folder || !vid) return null;
  return {
    provider: 'hc',
    id: `${folder}/${vid}`,
    key: `hc:${folder}/${vid}`,
    folder: String(folder),
    vid: String(vid),
    title: String(x.title || 'Video'),
    cover: x.poster || x.thumbnail || `https://cdn1.images.hentaicity.com/videos/${folder}/${vid}/main.jpg`,
    year: '',
    rating: 0,
    genre: 'HentaiCity',
    type: 'movie',
    meta: '18+',
    adult: true,
  };
}

function hcStreams(data) {
  const s = data?.streams || {};
  const mp4 = s.mp4 || {};
  const streams = Object.entries(mp4)
    .filter(([, url]) => url)
    .map(([q, url]) => ({
      quality: q === 'default' ? 'Auto' : q,
      url,
      type: 'mp4',
      direct: url,
    }));
  if (s.hls) streams.unshift({ quality: 'HLS', url: s.hls, type: 'hls' });
  return { streams, best: (s.hls || mp4['1080p'] || mp4['720p'] || mp4.default || '') };
}

/* ---------------- IPTV ---------------- */
function iptvItem(c) {
  if (!c || !c.url) return null;
  return { id: c.url, name: c.name || 'Channel', url: c.url, logo: c.logo || '', group: c.group || '' };
}

export default async function (req) {
  createClientFromRequest(req);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');
    const page = Math.max(Number(body.page) || 1, 1);

    switch (action) {
      /* ---------- Home ---------- */
      case 'shelves': {
        const home = await upstream('/app/home');
        return Response.json(mbFeed(home));
      }

      /* ---------- MovieBox browse ---------- */
      case 'browse': {
        const tabId = body.kind === 'series' ? 3 : 2;
        const data = await upstream(`/mb/tab/${tabId}?page=${page}`);
        const feed = mbFeed(data, false, body.kind === 'series' ? 'series' : 'movie');
        return Response.json({ items: feed.items, hasMore: feed.items.length > 0 });
      }

      case 'search': {
        const q = String(body.q || '').trim().slice(0, 80);
        if (!q) return Response.json({ items: [], hasMore: false });
        const tab = body.tab === 'movie' ? '/mb/movies' : body.tab === 'series' ? '/mb/series' : '/mb/search';
        const data = await upstream(`${tab}?q=${encodeURIComponent(q)}&page=${page}`);
        return Response.json({
          items: mbSearchList(data),
          hasMore: Boolean(data?.pager?.hasMore),
        });
      }

      case 'suggest': {
        const q = String(body.q || '').trim().slice(0, 60);
        if (!q) return Response.json({ items: [] });
        const data = await upstream(`/mb/suggest?q=${encodeURIComponent(q)}`, 12000);
        return Response.json({ items: (data.items || []).map((s) => mbItem(s)).filter(Boolean).slice(0, 10) });
      }

      case 'detail': {
        const id = String(body.id || '');
        if (!ID_RE.test(id)) return Response.json({ error: 'invalid id' }, { status: 400 });
        const d = await upstream(`/mb/detail/${id}`);
        const staff = d.staffList || [];
        return Response.json({
          provider: 'mb',
          id: String(d.subjectId || id),
          title: d.title || 'Untitled',
          description: d.description || '',
          year: String(d.releaseDate || '').slice(0, 4),
          genre: d.genre || '',
          cover: d.cover?.url || '',
          rating: num(d.imdbRatingValue),
          duration: d.duration || '',
          country: d.countryName || '',
          language: d.language || '',
          isSeries: Number(d.subjectType) === 2,
          cast: staff
            .filter((s) => Number(s.staffType) === 1)
            .slice(0, 12)
            .map((s) => ({ name: s.name, role: s.character || '', photo: s.avatarUrl || '' })),
          director: staff.find((s) => Number(s.staffType) === 2)?.name || '',
        });
      }

      case 'seasons': {
        const id = String(body.id || '');
        if (!ID_RE.test(id)) return Response.json({ error: 'invalid id' }, { status: 400 });
        const d = await upstream(`/mb/seasons/${id}`);
        return Response.json({
          seasons: (d.seasons || []).map((s) => ({ season: Number(s.se), episodes: Number(s.maxEp) || 0 })),
        });
      }

      case 'stream': {
        const id = String(body.id || '');
        if (!ID_RE.test(id)) return Response.json({ error: 'invalid id' }, { status: 400 });
        const se = Number(body.se) || 0;
        const ep = Number(body.ep) || 0;
        const data = await upstream(`/mb/stream/${id}?se=${se}&ep=${ep}`);
        const streams = (data.streams || [])
          .filter((s) => s.play_url || s.direct_url)
          .map((s) => ({
            quality: typeof s.quality === 'number' ? `${s.quality}p` : String(s.quality || 'Auto'),
            codec: s.codec || '',
            size: Number(s.size) || 0,
            url: s.play_url || s.direct_url,
            direct: s.direct_url || '',
            type: String(s.play_url || '').includes('.m3u8') ? 'hls' : 'mp4',
          }));
        return Response.json({ streams, best: data.best || streams[0]?.url || '' });
      }

      /* ---------- Anime ---------- */
      case 'anime_home': {
        const [home, hero, top10] = await Promise.all([
          upstream('/ha/home').catch(() => ({})),
          upstream('/ha/hero').catch(() => ({})),
          upstream('/ha/top10').catch(() => ({})),
        ]);
        return Response.json(animeHome(home, hero, top10));
      }

      case 'anime_catalog': {
        const d = await upstream('/ha/catalog', 30000);
        return Response.json({
          movies: (d.movies || []).map((x) => animeItem(x, 'movie')).filter(Boolean),
          series: (d.series || []).map((x) => animeItem(x, 'series')).filter(Boolean),
        });
      }

      case 'anime_search': {
        const q = String(body.q || '').trim().slice(0, 80);
        if (!q) return Response.json({ items: [] });
        const d = await upstream(`/ha/search?q=${encodeURIComponent(q)}`);
        return Response.json({ items: (d.items || []).map((x) => animeItem(x)).filter(Boolean) });
      }

      case 'anime_detail': {
        const id = String(body.id || '').trim().slice(0, 200);
        if (!id) return Response.json({ error: 'id is required' }, { status: 400 });
        const d = await upstream(`/ha/details?id=${encodeURIComponent(id)}`);
        const seasons = Object.keys(d.seasons || {})
          .sort((a, b) => Number(a) - Number(b))
          .map((key) => ({
            season: Number(key) || 1,
            episodes: (d.seasons[key] || []).map((e: any) => ({
              episode: Number(e.episode) || 1,
              title: e.title || '',
            })),
          }));
        return Response.json({
          provider: 'an',
          id,
          title: d.title || 'Untitled',
          poster: d.poster || d.backdrop || d.banner || '',
          overview: d.overview || '',
          genres: d.genres || [],
          rating: num(d.rating),
          year: String(d.year || '').slice(0, 4),
          type: d.type === 'movie' ? 'movie' : 'series',
          languages: d.languages || [],
          seasons,
        });
      }

      /* ---------- 4K Hub ---------- */
      case 'fourk_home': {
        const list = await upstream('/fk/home', 30000);
        return Response.json({ items: (Array.isArray(list) ? list : []).map(fkItem).filter(Boolean) });
      }

      case 'fourk_category': {
        const slug = String(body.slug || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
        if (!slug) return Response.json({ items: [] });
        const list = await upstream(`/fk/category/${slug}?page=${page}`, 30000);
        return Response.json({ items: (Array.isArray(list) ? list : []).map(fkItem).filter(Boolean) });
      }

      case 'fourk_search': {
        const q = String(body.q || '').trim().slice(0, 80);
        if (!q) return Response.json({ items: [] });
        const list = await upstream(`/fk/search?q=${encodeURIComponent(q)}`, 30000);
        return Response.json({ items: (Array.isArray(list) ? list : []).map(fkItem).filter(Boolean) });
      }

      /* ---------- Drama ---------- */
      case 'drama_browse': {
        const q = String(body.q || '').trim().slice(0, 80);
        const filter = ['all', 'series', 'movies'].includes(body.filter) ? body.filter : 'all';
        const path = q
          ? `/dr/search?q=${encodeURIComponent(q)}&page=${page}&filter=${filter}`
          : `/dr/home?page=${page}&filter=${filter}`;
        const d = await upstream(path);
        const items = (d.items || []).map(drItem).filter(Boolean);
        const lastPage = Number(d.last_page) || 0;
        return Response.json({ items, hasMore: lastPage ? page < lastPage : items.length > 0 });
      }

      case 'drama_detail': {
        const id = String(body.id || '').replace(/[^0-9]/g, '').slice(0, 12);
        if (!id) return Response.json({ error: 'invalid id' }, { status: 400 });
        const d = await upstream(`/dr/detail?id=${id}`);
        const item = d.item || {};
        return Response.json({
          provider: 'dr',
          id,
          title: d.title || item.title || 'Untitled',
          original_title: item.common_title || '',
          poster: d.poster || item.poster || '',
          year: String(d.year || item.year || '').slice(0, 4),
          category: item.category || '',
          views: item.views || '',
          type: /series/i.test(d.content || item.content || '') ? 'series' : 'movie',
          streams: (d.streams || []).filter((s) => s?.url || s?.link).map((s) => ({
            quality: s.quality || s.label || 'Auto',
            url: s.url || s.link,
          })),
          note: d.note || '',
        });
      }

      /* ---------- Live TV ---------- */
      case 'iptv': {
        const source = Math.min(Math.max(Number(body.source) || 1, 0), 5);
        const list = await upstream(`/iptv/channels?source=${source}&limit=4000`, 45000);
        return Response.json({ items: (Array.isArray(list) ? list : []).map(iptvItem).filter(Boolean) });
      }

      /* ---------- Midnight (adult) ---------- */
      case 'adult_home': {
        const data = await upstream('/mb/adult/home');
        return Response.json(mbFeed(data, true));
      }

      case 'adult_search': {
        const q = String(body.q || '').trim().slice(0, 80);
        if (!q) return Response.json({ items: [] });
        const data = await upstream(`/mb/adult?q=${encodeURIComponent(q)}&page=${page}`);
        return Response.json({ items: mbSearchList(data, true), hasMore: Boolean(data?.pager?.hasMore) });
      }

      /* ---------- HentaiCity ---------- */
      case 'hc_home': {
        const d = await upstream('/hc/home', 30000);
        const sections = [];
        if (d.recent?.length) sections.push({ id: 'recent', title: 'Recently added', items: d.recent.map(hcItem).filter(Boolean) });
        if (d.popular?.length) sections.push({ id: 'popular', title: 'Popular', items: d.popular.map(hcItem).filter(Boolean) });
        for (const sec of d.sections || []) {
          const items = (sec.items || []).map(hcItem).filter(Boolean);
          if (items.length) sections.push({ id: clean(sec.title), title: clean(sec.title), items });
        }
        return Response.json({ sections, items: sections.flatMap((s) => s.items) });
      }

      case 'hc_feed': {
        const d = await upstream(`/hc/feed?page=${page}`);
        return Response.json({ items: (d.items || []).map(hcItem).filter(Boolean) });
      }

      case 'hc_search': {
        const q = String(body.q || '').trim().slice(0, 80);
        if (!q) return Response.json({ items: [] });
        const d = await upstream(`/hc/search?q=${encodeURIComponent(q)}`);
        return Response.json({ items: (d.items || []).map(hcItem).filter(Boolean) });
      }

      case 'hc_watch': {
        const folder = String(body.folder || '').replace(/[^0-9]/g, '').slice(0, 8);
        const vid = String(body.vid || '').replace(/[^0-9]/g, '').slice(0, 12);
        if (!folder || !vid) return Response.json({ error: 'invalid video' }, { status: 400 });
        const d = await upstream(`/hc/watch?folder=${folder}&vid=${vid}`);
        const { streams, best } = hcStreams(d);
        return Response.json({ folder, vid, poster: d.streams?.poster_hd || d.streams?.poster || '', streams, best });
      }

      /* ---------- Downloads / tools ---------- */
      case 'download_search': {
        const q = String(body.q || '').trim().slice(0, 80);
        if (!q) return Response.json({ groups: [] });
        const enc = encodeURIComponent(q);
        const [mb, fk, ha] = await Promise.allSettled([
          upstream(`/mb/search?q=${enc}`),
          upstream(`/fk/search?q=${enc}`, 30000),
          upstream(`/ha/search?q=${enc}`),
        ]);
        const groups = [];
        if (mb.status === 'fulfilled') {
          const items = mbSearchList(mb.value);
          if (items.length) groups.push({ id: 'mb', title: 'MovieBox — direct MP4', items });
        }
        if (fk.status === 'fulfilled') {
          const items = (Array.isArray(fk.value) ? fk.value : []).map(fkItem).filter(Boolean);
          if (items.length) groups.push({ id: 'fk', title: '4K Hub — resolved links', items });
        }
        if (ha.status === 'fulfilled') {
          const items = (ha.value?.items || []).map((x) => animeItem(x)).filter(Boolean);
          if (items.length) groups.push({ id: 'an', title: 'Anime — servers', items });
        }
        return Response.json({ groups });
      }

      case 'resolve': {
        const url = String(body.url || '').trim().slice(0, 400);
        if (!/^https?:\/\//i.test(url)) return Response.json({ error: 'Paste a full link starting with http' }, { status: 400 });
        const enc = encodeURIComponent(url);
        const [a, b] = await Promise.allSettled([
          upstream(`/tools/resolve?url=${enc}`, 45000),
          upstream(`/tools/mp4?url=${enc}`, 45000),
        ]);
        const links = [];
        const seen = new Set();
        for (const r of [a, b]) {
          if (r.status !== 'fulfilled') continue;
          for (const l of r.value?.links || []) {
            if (!l?.url || seen.has(l.url) || l.kind === 'error') continue;
            seen.add(l.url);
            links.push({ label: l.label || 'Link', url: l.url, kind: l.kind || 'direct', note: l.note || '' });
          }
        }
        return Response.json({ links });
      }

      default:
        return Response.json({ error: 'unknown action' }, { status: 400 });
    }
  } catch (error) {
    return Response.json({ error: error.message || 'Plex source unavailable' }, { status: 502 });
  }
}