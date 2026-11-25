// MovieLinkBD public scraper API (foxsapp worker): home sections, search,
// details, episodes and direct streams. When that API is blocked upstream,
// everything falls back to the original catalog scraper in cineSource.ts.
import { catalog } from './cineSource.ts';

const API = 'https://movielinkbd.foxsapp.workers.dev/api/movielinkbd';
const HOST = /(^|\.)movielinkbd\.[a-z]{2,8}$/i;

const text = (value: any) => String(value ?? '').replace(/\s+/g, ' ').trim();

const httpsUrl = (value: any) => {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
};

const sourceUrl = (value: any) => {
  const url = httpsUrl(value);
  return url && HOST.test(new URL(url).hostname) ? url : '';
};

export const isSourceUrl = (value: any) => !!sourceUrl(value);

const list = (value: any) => (Array.isArray(value) ? value : []);
const words = (value: any) => list(value)
  .map((item: any) => (typeof item === 'string' ? text(item) : text(item?.name)))
  .filter(Boolean)
  .slice(0, 12);

const cache = new Map<string, any>();

async function memo(key: string, ttl: number, load: () => Promise<any>) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await load();
  if (cache.size >= 30) cache.delete(cache.keys().next().value as string);
  cache.set(key, { value, expires: Date.now() + ttl });
  return value;
}

async function getJson(path: string, timeout = 25000) {
  const response = await fetch(`${API}${path}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(timeout),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(text(data?.error) || `MovieLinkBD API returned HTTP ${response.status}.`);
  return data || {};
}

function card(item: any) {
  return {
    title: text(item?.title),
    image: httpsUrl(item?.image || item?.poster),
    url: sourceUrl(item?.link || item?.url),
    path: '',
    type: text(item?.type),
    quality: text(item?.quality),
    rating: text(item?.rating),
    views: text(item?.views),
    upload_time: text(item?.upload_time),
  };
}

const FALLBACK_SECTIONS = [
  { id: 'movies', title: 'Movies', category: 'movies' },
  { id: 'series', title: 'Series', category: 'series' },
  { id: 'anime', title: 'Anime', category: 'anime' },
  { id: 'hindi', title: 'Hindi', category: 'hindi' },
  { id: 'english', title: 'English', category: 'english' },
  { id: 'dual', title: 'Dual audio', category: 'dual' },
];

async function scraperHome() {
  const built = await Promise.all(FALLBACK_SECTIONS.map(async (section) => {
    try {
      const result = await catalog({ query: '', category: section.category, page: 1 });
      return {
        id: section.id,
        title: section.title,
        items: result.items.slice(0, 24).map((item: any) => ({
          title: text(item.title),
          image: httpsUrl(item.poster_url),
          url: '',
          path: String(item.path || ''),
          type: text(item.kind),
          quality: '',
          rating: '',
          views: '',
          upload_time: '',
        })),
      };
    } catch { return null; }
  }));
  return built.filter((section: any) => section && section.items.length);
}

export async function apiHome(ott = '') {
  return memo(`home:${ott}`, 600000, async () => {
    try {
      const data = await getJson(`/home${ott ? `?ott=${encodeURIComponent(ott)}` : ''}`);
      const sections = list(data?.sections)
        .map((section: any) => ({
          id: text(section?.id) || text(section?.title),
          title: text(section?.title),
          items: list(section?.items).map(card).filter((item) => item.title && item.url),
        }))
        .filter((section) => section.title && section.items.length);
      const platforms = list(data?.ott_platforms)
        .map((platform: any) => ({ name: text(platform?.name), slug: text(platform?.slug), logo: httpsUrl(platform?.logo) }))
        .filter((platform) => platform.slug);
      if (!sections.length) throw new Error('The public catalog returned no sections.');
      return { sections, ott: platforms, source: 'api' };
    } catch (error) {
      const sections = await memo('home:fallback', 600000, scraperHome);
      return { sections, ott: [], source: 'scraper', note: text((error as any)?.message) };
    }
  });
}

export async function apiSearch(query: string) {
  const [apiResult, scrapeResult] = await Promise.allSettled([
    getJson(`/search?q=${encodeURIComponent(query)}`),
    catalog({ query, category: 'all', page: 1 }),
  ]);
  const apiItems = apiResult.status === 'fulfilled'
    ? list(apiResult.value?.results).map(card).filter((item) => item.title && item.url)
    : [];
  const scrapeItems = scrapeResult.status === 'fulfilled'
    ? scrapeResult.value.items.map((item: any) => ({
      title: text(item.title),
      image: httpsUrl(item.poster_url),
      url: '',
      path: String(item.path || ''),
      type: text(item.kind),
      quality: '',
      rating: '',
      views: '',
      upload_time: '',
    }))
    : [];
  const seen = new Set<string>();
  const items = [...apiItems, ...scrapeItems].filter((item) => {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { query, items: items.slice(0, 48) };
}

function apiDetails(url: string) {
  return getJson(`/details?url=${encodeURIComponent(url)}`).then((data: any) => ({
    title: text(data?.title),
    type: text(data?.type),
    year: text(data?.release_year || data?.year),
    quality: text(data?.quality),
    rating: text(data?.rating || data?.imdb_rating),
    runtime: text(data?.runtime || data?.duration),
    poster: httpsUrl(data?.poster || data?.poster_url || data?.image),
    backdrop: httpsUrl(data?.backdrop || data?.backdrop_url),
    overview: text(data?.synopsis || data?.overview || data?.story || data?.description),
    genres: words(data?.genres),
    languages: words(data?.languages),
    cast: list(data?.cast)
      .map((person: any) => ({
        name: text(person?.name || person),
        role: text(person?.role || person?.character),
        image: httpsUrl(person?.image || person?.profile_path || person?.photo),
      }))
      .filter((person) => person.name)
      .slice(0, 14),
    screenshots: list(data?.screenshots).map(httpsUrl).filter(Boolean).slice(0, 6),
    verdict: data?.community_verdict
      ? {
        score: text(data.community_verdict?.score),
        label: text(data.community_verdict?.label),
        votes: Number(data.community_verdict?.total_votes) || 0,
      }
      : null,
  }));
}

function episodeList(value: any) {
  return list(value)
    .map((episode: any) => ({
      id: text(episode?.id || episode?.epNum),
      num: text(episode?.epNum || episode?.episode || episode?.number),
      title: text(episode?.title) || `Episode ${text(episode?.epNum || episode?.episode)}`,
      link: sourceUrl(episode?.link),
    }))
    .filter((episode) => episode.id || episode.num);
}

export async function apiEpisodes(url: string) {
  const data = await getJson(`/episodes?url=${encodeURIComponent(url)}`, 30000);
  const seasons = list(data?.seasons)
    .map((season: any) => {
      const number = text(season?.seasonNum || season?.season) || '1';
      return {
        season: number,
        name: text(season?.name) || `Season ${number}`,
        episodes: episodeList(season?.episodes),
      };
    })
    .filter((season) => season.episodes.length);
  if (seasons.length) return seasons;
  const flat = episodeList(data?.episodes);
  return flat.length ? [{ season: '1', name: 'Season 1', episodes: flat }] : [];
}

export async function apiStreams(url: string, ep = '') {
  const data = await getJson(`/streams?url=${encodeURIComponent(url)}${ep ? `&ep=${encodeURIComponent(ep)}` : ''}`, 40000);
  const pick = (item: any) => ({
    server: text(item?.server) || 'Stream',
    quality: text(item?.quality) || 'Auto',
    language: text(item?.language),
    link: httpsUrl(item?.link),
  });
  return {
    title: text(data?.title),
    streams: list(data?.streams).map(pick).filter((item) => item.link).slice(0, 30),
    downloads: list(data?.downloads).map(pick).filter((item) => item.link).slice(0, 30),
  };
}

const titleFromUrl = (url: string) => {
  try {
    const segment = new URL(url).pathname.split('/').filter(Boolean).pop() || '';
    return segment
      .replace(/^mKs_/i, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b[a-z0-9]{18,}\b/gi, '')
      .trim();
  } catch { return ''; }
};

// "Janata Bar (2025) Full HD" jaise naam se catalog search fail ho jati hai,
// isliye saaf naam se bhi try karte hain (year, quality tags hata kar).
const cleanQueries = (value: string) => {
  const base = text(value)
    .replace(/\((?:19|20)\d{2}\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b(?:full|hd|web-?dl|webrip|bluray|dual audio|hindi dubbed|hindi|english|complete)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const short = base.split(' ').filter(Boolean).slice(0, 5).join(' ');
  return [...new Set([text(value), base, short].filter(Boolean))];
};

async function findCatalogPath(query: string) {
  for (const candidate of cleanQueries(query)) {
    const found = await catalog({ query: candidate, category: 'all', page: 1 }).catch(() => null);
    const match = found?.items?.[0];
    if (match?.path) return match;
  }
  return null;
}

export async function cineTitle({ url = '', path = '', q = '' }) {
  if (path) return { mode: 'scraper', path };
  const target = sourceUrl(url);
  if (!target) {
    const query = text(q);
    if (!query) throw new Error('Select a title from the MovieLinkBD catalog.');
    const match = await findCatalogPath(query);
    if (!match) throw new Error('This title is not available from the original source right now.');
    return { mode: 'scraper', path: match.path, title: match.title };
  }
  try {
    const details = await apiDetails(target);
    const serial = /series|drama|anime|tv/i.test(details.type);
    const seasons = serial ? await apiEpisodes(target).catch(() => []) : [];
    return { mode: 'api', url: target, details, seasons };
  } catch (error) {
    const query = text(q) || titleFromUrl(target);
    if (!query) throw error;
    const match = await findCatalogPath(query);
    if (!match) throw new Error('This title is not available from the original source right now.');
    return { mode: 'scraper', path: match.path, title: match.title, note: text((error as any)?.message) };
  }
}