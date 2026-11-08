import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const BASE = 'https://eliteplex-api.vercel.app';
const ID_RE = /^\d{6,25}$/;

async function upstream(path) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`Upstream responded ${res.status}`);
  const json = await res.json();
  if (json?.ok === false) throw new Error(json.error || 'Upstream error');
  return json?.data ?? json;
}

export function card(subject) {
  if (!subject || !subject.subjectId) return null;
  const cover = typeof subject.cover === 'string' ? subject.cover : subject.cover?.url || '';
  const genre = typeof subject.genre === 'string' ? subject.genre : '';
  const kind = subject.subjectType ?? subject.type;
  return {
    id: String(subject.subjectId),
    title: subject.title || 'Untitled',
    year: String(subject.releaseDate || subject.year || '').slice(0, 4),
    genre: genre.split(',')[0]?.trim() || '',
    cover,
    rating: Number(subject.imdbRate || subject.imdbRatingValue || 0) || 0,
    type: Number(kind) === 2 ? 'series' : 'movie',
  };
}

function cleanTitle(title) {
  return String(title || 'More')
    .replace(/[^\x20-\x7E]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || 'More';
}

function normKey(title) {
  return String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
}

function shelvesFrom(home) {
  const feed = home?.shelves?.[0]?.raw?.items || [];
  const groups = [];
  let comingSoon = [];

  const push = (title, list) => {
    const mapped = list.map(card).filter(Boolean);
    if (!mapped.length) return;
    const key = normKey(title);
    const existing = groups.find((g) => g.key === key);
    if (existing) {
      const ids = new Set(existing.items.map((i) => i.id));
      for (const item of mapped) if (!ids.has(item.id) && existing.items.length < 20) existing.items.push(item);
      return;
    }
    groups.push({ key, title: cleanTitle(title), items: mapped.slice(0, 20) });
  };

  for (const item of feed) {
    if (item.type === 'RANKING_LIST_MULTI_TAB') {
      for (const sub of item.rankingListData?.items || []) push(sub.title, sub.subjects || []);
    } else if (item.type === 'SUBJECTS_MOVIE') {
      push(item.title, item.subjects || []);
    } else if (item.type === 'APPOINTMENT_LIST') {
      comingSoon = (item.subjects || []).map(card).filter(Boolean);
    }
  }

  const rows = groups.map((g, index) => ({ id: `row-${index}`, title: g.title, items: g.items }));
  const hero = [];
  for (const row of rows) {
    for (const item of row.items) {
      if (hero.length >= 6) break;
      if (!hero.some((h) => h.id === item.id)) hero.push(item);
    }
    if (hero.length >= 6) break;
  }

  return { rows, comingSoon, hero };
}

export default async function (req) {
  createClientFromRequest(req);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    if (action === 'shelves') {
      const home = await upstream('/app/home');
      return Response.json(shelvesFrom(home));
    }

    if (action === 'search') {
      const q = String(body.q || '').trim().slice(0, 80);
      if (!q) return Response.json({ error: 'q is required' }, { status: 400 });
      const page = Math.max(Number(body.page) || 1, 1);
      const tab = body.tab === 'movie' ? '/mb/movies' : body.tab === 'series' ? '/mb/series' : '/mb/search';
      const data = await upstream(`${tab}?q=${encodeURIComponent(q)}&page=${page}`);
      const items = (data.items || []).map(card).filter(Boolean);
      return Response.json({ items, hasMore: Boolean(data.pager?.hasMore) });
    }

    if (action === 'detail') {
      const id = String(body.id || '');
      if (!ID_RE.test(id)) return Response.json({ error: 'invalid id' }, { status: 400 });
      const d = await upstream(`/mb/detail/${id}`);
      const staff = d.staffList || [];
      return Response.json({
        id: String(d.subjectId || id),
        title: d.title || 'Untitled',
        description: d.description || '',
        year: String(d.releaseDate || '').slice(0, 4),
        genre: d.genre || '',
        cover: d.cover?.url || '',
        rating: Number(d.imdbRatingValue || 0) || 0,
        duration: d.duration || '',
        country: d.countryName || '',
        language: d.language || '',
        isSeries: Number(d.subjectType) === 2,
        cast: staff
          .filter((s) => Number(s.staffType) === 1)
          .slice(0, 12)
          .map((s) => ({ name: s.name, role: s.character || '', photo: s.avatarUrl || '' })),
        director: staff.find((s) => Number(s.staffType) === 2)?.name || '',
        trailer: d.trailer?.VideoAddress?.url || '',
      });
    }

    if (action === 'seasons') {
      const id = String(body.id || '');
      if (!ID_RE.test(id)) return Response.json({ error: 'invalid id' }, { status: 400 });
      const d = await upstream(`/mb/seasons/${id}`);
      return Response.json({
        seasons: (d.seasons || []).map((s) => ({ season: Number(s.se), episodes: Number(s.maxEp) || 0 })),
      });
    }

    if (action === 'stream') {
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
        }));
      return Response.json({ streams, best: data.best || streams[0]?.url || '' });
    }

    return Response.json({ error: 'unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message || 'Plex source unavailable' }, { status: 502 });
  }
}