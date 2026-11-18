import { base44 } from "@/api/base44Client";
import { withRetry } from "@/lib/withRetry";

export const IMG = "https://image.tmdb.org/t/p/";

export const img = (path, size = "w500") => (path ? `${IMG}${size}${path}` : "");

async function call(payload) {
  const res = await withRetry(() => base44.functions.invoke("tmdb", payload));
  const data = res.data || {};
  if (data.error) {
    const err = new Error(data.error);
    err.code = data.code || "tmdb_error";
    throw err;
  }
  return data;
}

// Catalog 10 minute tak cache rehta hai — har page open par function call (aur credits) nahi lagte.
const HOME_TTL = 10 * 60 * 1000;
let homeCache = null;

export const getHome = () => {
  if (homeCache && homeCache.expires > Date.now()) return Promise.resolve(homeCache.data);
  return call({ action: "home" }).then((data) => {
    homeCache = { data, expires: Date.now() + HOME_TTL };
    return data;
  });
};
export const searchMedia = (query, page = 1) => call({ action: "search", query, page });
export const getDetails = (type, id) => call({ action: "details", type, id });
export const getSeason = (id, season) => call({ action: "season", id, season });
export const getGenres = () => call({ action: "genres" });
export const getProviders = () => call({ action: "providers" });
export const discoverMedia = (opts = {}) => call({ action: "discover", ...opts });