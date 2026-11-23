import { base44 } from "@/api/base44Client";

async function call(payload) {
  const res = await base44.functions.invoke("cineSource", payload);
  const data = res.data || {};
  if (data.error) throw new Error(data.error);
  return data;
}

export const cineHome = (ott = "") => call({ action: "home", ott });
export const cineSearch = (query) => call({ action: "search", query });
export const cineTitle = ({ url = "", path = "", q = "" }) => call({ action: "title", url, path, q });
export const cineStreams = ({ url, ep = "" }) => call({ action: "streams", url, ep });