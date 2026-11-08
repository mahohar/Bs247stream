import { base44 } from "@/api/base44Client";

async function call(payload) {
  const res = await base44.functions.invoke("plexApi", payload);
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
}

async function unlockCall(payload) {
  const res = await base44.functions.invoke("plexUnlock", payload);
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
}

/* ---------- Home + MovieBox ---------- */
export const getPlexShelves = () => call({ action: "shelves" });
export const browsePlex = (kind, page = 1) => call({ action: "browse", kind, page });
export const searchPlex = (q, page = 1, tab = "all") => call({ action: "search", q, page, tab });
export const suggestPlex = (q) => call({ action: "suggest", q });
export const getPlexDetail = (id) => call({ action: "detail", id });
export const getPlexSeasons = (id) => call({ action: "seasons", id });
export const getPlexStream = (id, se = 0, ep = 0) => call({ action: "stream", id, se, ep });

/* ---------- Anime ---------- */
export const getAnimeHome = () => call({ action: "anime_home" });
export const getAnimeCatalog = () => call({ action: "anime_catalog" });
export const searchAnime = (q) => call({ action: "anime_search", q });
export const getAnimeDetail = (id) => call({ action: "anime_detail", id });

/* ---------- 4K Hub ---------- */
export const getFourKHome = () => call({ action: "fourk_home" });
export const getFourKCategory = (slug, page = 1) => call({ action: "fourk_category", slug, page });
export const searchFourK = (q) => call({ action: "fourk_search", q });

/* ---------- Drama ---------- */
export const browseDrama = (q = "", filter = "all", page = 1) =>
  call({ action: "drama_browse", q, filter, page });
export const getDramaDetail = (id) => call({ action: "drama_detail", id });

/* ---------- Live TV ---------- */
export const getIptvChannels = (source = 1) => call({ action: "iptv", source });

/* ---------- Midnight + HentaiCity ---------- */
export const getAdultHome = () => call({ action: "adult_home" });
export const searchAdult = (q, page = 1) => call({ action: "adult_search", q, page });
export const getHentaiHome = () => call({ action: "hc_home" });
export const getHentaiFeed = (page = 1) => call({ action: "hc_feed", page });
export const searchHentai = (q) => call({ action: "hc_search", q });
export const getHentaiVideo = (folder, vid) => call({ action: "hc_watch", folder, vid });

/* ---------- Downloads + tools ---------- */
export const searchDownloads = (q) => call({ action: "download_search", q });
export const resolveLinks = (url) => call({ action: "resolve", url });

/* ---------- Unlock gate ---------- */
export const startPlexUnlock = (target, label, owner) =>
  unlockCall({ action: "start", target, label, owner });

export const getPlexContent = (token, se = 0, ep = 0, movie = false) =>
  unlockCall({ action: "content", token, se, ep, movie });

/* ---------- helpers ---------- */
export const isHls = (url) => /\.m3u8(\?|$)/i.test(String(url || ""));

export function plexPath(item) {
  const provider = item.provider || "mb";
  if (provider === "an") return `/plex/anime/${encodeURIComponent(item.id)}`;
  if (provider === "fk") {
    const title = encodeURIComponent(item.title || "");
    return `/plex/release?path=${encodeURIComponent(item.id)}&title=${title}`;
  }
  if (provider === "dr") return `/plex/drama/${encodeURIComponent(item.id)}`;
  if (provider === "hc") {
    const [folder, vid] = String(item.id).split("/");
    return `/plex/hc/${folder}/${vid}`;
  }
  return `/plex/${item.id}`;
}

export const formatSize = (bytes) => {
  if (!bytes) return "";
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  return `${Math.round(bytes / 1024 ** 2)} MB`;
};