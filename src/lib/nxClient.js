import { base44 } from "@/api/base44Client";

export const NX_BASE = "https://nxsha.space";
const POSTER = "https://image.tmdb.org/t/p/w500";
const BACKDROP = "https://image.tmdb.org/t/p/w1280";

const normalizeType = (type) => (type === "tv" ? "tv" : "movie");

export function toCard(item) {
  const cover = item.poster_path ? `${POSTER}${item.poster_path}` : item.backdrop_path ? `${BACKDROP}${item.backdrop_path}` : "";
  return {
    id: String(item.id),
    type: item.media_type === "tv" ? "tv" : "movie",
    title: item.title || "",
    cover,
    rating: Number(item.vote_average) || 0,
    year: String(item.release_date || "").slice(0, 4),
    overview: item.overview || "",
  };
}

export const toCards = (list) => (list || []).filter((i) => i && i.media_type !== "person").map(toCard);

export const titlePath = (item) => `/plex/${normalizeType(item.type)}/${item.id}`;

export const watchPath = (type, id, season, episode) => {
  const base = `/plex/watch/${normalizeType(type)}/${id}`;
  if (normalizeType(type) !== "tv") return base;
  return `${base}?s=${season || 1}&e=${episode || 1}`;
};

export const downloadPath = (type, id, season, episode) => {
  const base = `/plex/download/${normalizeType(type)}/${id}`;
  if (normalizeType(type) !== "tv") return base;
  return `${base}?s=${season || 1}&e=${episode || 1}`;
};

export function embedUrl({ type = "movie", id, season = 1, episode = 1 }) {
  const kind = normalizeType(type);
  const path =
    kind === "tv"
      ? `${NX_BASE}/embed/tv/${id}/${season || 1}/${episode || 1}`
      : `${NX_BASE}/embed/movie/${id}`;
  const params = new URLSearchParams({
    color: "#1fe0f9",
    autoplay: "false",
    disable_dl_button: "true",
    disable_app_ad: "true",
  });
  return `${path}?${params.toString()}`;
}

const EMPTY = { providers: [], items: [], counts: {} };

export async function getDownloadNodes({ type, id, season, episode }) {
  try {
    const res = await base44.functions.invoke("nxApi", {
      action: "downloads",
      type: normalizeType(type),
      id,
      season,
      episode,
    });
    const data = res.data || {};
    if (data.error) return EMPTY;
    return { providers: data.providers || [], items: data.items || [], counts: data.counts || {} };
  } catch (e) {
    // Node band ho to page par error ki jagah backup source chalta hai
    return EMPTY;
  }
}