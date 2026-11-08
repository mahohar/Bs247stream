import { base44 } from "@/api/base44Client";

async function call(payload) {
  const res = await base44.functions.invoke("plexApi", payload);
  if (res.data?.error) throw new Error(res.data.error);
  return res.data;
}

export const getPlexShelves = () => call({ action: "shelves" });

export const searchPlex = (q, page = 1, tab = "all") => call({ action: "search", q, page, tab });

export const getPlexDetail = (id) => call({ action: "detail", id });

export const getPlexSeasons = (id) => call({ action: "seasons", id });

export const getPlexStream = (id, se = 0, ep = 0) => call({ action: "stream", id, se, ep });

export const formatSize = (bytes) => {
  if (!bytes) return "";
  const gb = bytes / 1024 ** 3;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  return `${Math.round(bytes / 1024 ** 2)} MB`;
};