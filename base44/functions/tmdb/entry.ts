import { secrets } from 'base44:runtime';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { storedSecret } from '../../shared/secrets.ts';

// TMDB key sirf server par rehti hai — browser ko kabhi nahi jati.
const BASE = 'https://api.themoviedb.org/3';
const TTL = 10 * 60 * 1000;
const cache = new Map();

function isV4(key) {
  return key.startsWith('ey') && key.length > 60;
}

async function tmdbFetch(key, path, params = {}) {
  const url = new URL(`${BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  });
  if (!isV4(key)) url.searchParams.set('api_key', key);

  const cacheKey = url.toString();
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit.data;

  const res = await fetch(cacheKey, {
    headers: isV4(key) ? { Authorization: `Bearer ${key}`, accept: 'application/json' } : { accept: 'application/json' },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TMDB ${res.status}: ${text.slice(0, 160)}`);
  }
  const data = await res.json();
  if (cache.size > 300) cache.clear();
  cache.set(cacheKey, { data, expires: Date.now() + TTL });
  return data;
}

function trimCard(r) {
  return {
    id: r.id,
    media_type: r.media_type || (r.first_air_date ? 'tv' : 'movie'),
    title: r.title || r.name || '',
    poster_path: r.poster_path || null,
    backdrop_path: r.backdrop_path || null,
    vote_average: r.vote_average ?? 0,
    release_date: r.release_date || r.first_air_date || '',
    overview: r.overview || '',
    original_language: r.original_language || '',
  };
}

function trimCards(list) {
  return (list || [])
    .filter((r) => r && r.media_type !== 'person' && (r.poster_path || r.backdrop_path))
    .map(trimCard);
}

export default async function (req) {
  try {
    // Key pehle server env se, warna admin panel (Admin > API Keys) se saved value se
    const base44 = createClientFromRequest(req);
    const key = secrets.get('TMDB_API_KEY') || (await storedSecret(base44, 'TMDB_API_KEY'));
    if (!key) {
      return Response.json(
        { error: 'TMDB API key set nahi hai — Admin > API Keys me paste karo', code: 'not_configured' },
        { status: 503 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'home');
    const get = (path, params) => tmdbFetch(key, path, params);

    if (action === 'home') {
      const [trending, movies, tv, topRated, upcoming, nowPlaying, onAir] = await Promise.all([
        get('/trending/all/week'),
        get('/movie/popular'),
        get('/tv/popular'),
        get('/movie/top_rated'),
        get('/movie/upcoming'),
        get('/movie/now_playing'),
        get('/tv/on_the_air'),
      ]);

      // Naye releases: abhi cinema/OTT me aaye movies + on-air series, baari-baari
      const fresh = [];
      const np = trimCards(nowPlaying.results).map((r) => ({ ...r, media_type: 'movie' }));
      const oa = trimCards(onAir.results).map((r) => ({ ...r, media_type: 'tv' }));
      for (let i = 0; i < Math.max(np.length, oa.length); i++) {
        if (np[i]) fresh.push(np[i]);
        if (oa[i]) fresh.push(oa[i]);
      }

      return Response.json({
        trending: trimCards(trending.results).slice(0, 20),
        movies: trimCards(movies.results).slice(0, 20),
        tv: trimCards(tv.results).slice(0, 20),
        top_rated: trimCards(topRated.results).slice(0, 20),
        upcoming: trimCards(upcoming.results).slice(0, 20),
        new_releases: fresh.slice(0, 20),
      });
    }

    if (action === 'search') {
      const query = String(body.query || '').trim().slice(0, 100);
      if (!query) return Response.json({ error: 'query required' }, { status: 400 });
      const page = Math.min(Math.max(Number(body.page) || 1, 1), 10);
      const data = await get('/search/multi', { query, page, include_adult: 'false' });
      return Response.json({
        page: data.page,
        total_pages: data.total_pages,
        results: trimCards(data.results),
      });
    }

    if (action === 'details') {
      const type = body.type === 'tv' ? 'tv' : 'movie';
      const id = String(body.id || '').replace(/\D/g, '');
      if (!id) return Response.json({ error: 'id required' }, { status: 400 });
      const d = await get(`/${type}/${id}`, {
        append_to_response: 'credits,videos,external_ids,recommendations',
      });
      const trailer = (d.videos?.results || []).find((v) => v.site === 'YouTube' && v.type === 'Trailer')
        || (d.videos?.results || []).find((v) => v.site === 'YouTube');
      return Response.json({
        id: d.id,
        media_type: type,
        title: d.title || d.name || '',
        tagline: d.tagline || '',
        overview: d.overview || '',
        poster_path: d.poster_path || null,
        backdrop_path: d.backdrop_path || null,
        vote_average: d.vote_average ?? 0,
        vote_count: d.vote_count ?? 0,
        release_date: d.release_date || d.first_air_date || '',
        runtime: d.runtime || d.episode_run_time?.[0] || 0,
        status: d.status || '',
        genres: (d.genres || []).map((g) => g.name),
        imdb_id: d.imdb_id || d.external_ids?.imdb_id || '',
        trailer_key: trailer?.key || '',
        number_of_seasons: d.number_of_seasons || 0,
        seasons: (d.seasons || [])
          .filter((s) => s.season_number > 0)
          .map((s) => ({ season_number: s.season_number, name: s.name, episode_count: s.episode_count })),
        cast: (d.credits?.cast || []).slice(0, 12).map((c) => ({
          id: c.id,
          name: c.name,
          character: c.character || '',
          profile_path: c.profile_path || null,
        })),
        recommendations: trimCards(d.recommendations?.results).slice(0, 12),
      });
    }

    if (action === 'season') {
      const id = String(body.id || '').replace(/\D/g, '');
      const season = Math.max(Number(body.season) || 1, 1);
      if (!id) return Response.json({ error: 'id required' }, { status: 400 });
      const d = await get(`/tv/${id}/season/${season}`);
      return Response.json({
        season_number: d.season_number,
        episodes: (d.episodes || []).map((e) => ({
          episode_number: e.episode_number,
          name: e.name || '',
          overview: e.overview || '',
          still_path: e.still_path || null,
          air_date: e.air_date || '',
          runtime: e.runtime || 0,
        })),
      });
    }

    // OTT platforms (Netflix, Prime Video, JioHotstar …) — region ke hisaab se
    if (action === 'providers') {
      const region = String(body.region || 'IN').toUpperCase().slice(0, 2);
      const [m, t] = await Promise.all([
        get('/watch/providers/movie', { watch_region: region }),
        get('/watch/providers/tv', { watch_region: region }),
      ]);
      const map = new Map();
      const add = (p: any) => {
        if (!p?.provider_id || !p.provider_name) return;
        const priority = Number(p.display_priority ?? 999);
        const prev = map.get(p.provider_id);
        if (!prev || priority < prev.priority) {
          map.set(p.provider_id, {
            id: p.provider_id,
            name: p.provider_name,
            logo_path: p.logo_path || null,
            priority,
          });
        }
      };
      (m.results || []).forEach(add);
      (t.results || []).forEach(add);
      const providers = [...map.values()].sort((a, b) => a.priority - b.priority);
      return Response.json({ region, providers });
    }

    if (action === 'genres') {
      const [m, t] = await Promise.all([get('/genre/movie/list'), get('/genre/tv/list')]);
      return Response.json({
        movie: (m.genres || []).map((g) => ({ id: g.id, name: g.name })),
        tv: (t.genres || []).map((g) => ({ id: g.id, name: g.name })),
      });
    }

    // Browse: type + genre (naam se) + sort — genre id movie aur tv me alag hoti hai
    if (action === 'discover') {
      const requested = String(body.type || 'all');
      const type = requested === 'tv' ? 'tv' : requested === 'movie' ? 'movie' : 'all';
      const page = Math.min(Math.max(Number(body.page) || 1, 1), 10);
      const sortKey = String(body.sort || 'popularity.desc');
      const region = String(body.region || 'IN').toUpperCase().slice(0, 2);
      const genreName = String(body.genre || '').trim().slice(0, 40);
      const types = type === 'all' ? ['movie', 'tv'] : [type];

      const chunks = await Promise.all(
        types.map(async (t) => {
          const params = {
            sort_by: sortKey === 'primary_release_date.desc'
              ? (t === 'tv' ? 'first_air_date.desc' : 'primary_release_date.desc')
              : sortKey,
            page,
            include_adult: 'false',
          };
          if (sortKey === 'vote_average.desc') params['vote_count.gte'] = '200';
          const language = String(body.language || '').trim().slice(0, 5);
          if (language) params.with_original_language = language;
          // OTT browse: sirf wahi titles jo us platform par available hain
          const providerId = String(body.provider || '').replace(/\D/g, '').slice(0, 6);
          if (providerId) {
            params.with_watch_providers = providerId;
            params.watch_region = region;
            params.with_watch_monetization_types = 'flatrate';
          }
          if (genreName) {
            const list = await get(`/genre/${t}/list`);
            const found = (list.genres || []).find(
              (g) => String(g.name).toLowerCase() === genreName.toLowerCase()
            );
            if (!found) return [];
            params.with_genres = String(found.id);
          }
          const data = await get(`/discover/${t}`, params);
          return trimCards(data.results).slice(0, 20).map((r) => ({ ...r, media_type: t }));
        })
      );

      // Do liston ko baari-baari milao taaki browse mixed lage
      const merged = [];
      const max = Math.max(...chunks.map((c) => c.length), 0);
      for (let i = 0; i < max; i++) {
        for (const chunk of chunks) if (chunk[i]) merged.push(chunk[i]);
      }
      return Response.json({ page, results: merged.slice(0, 30) });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}