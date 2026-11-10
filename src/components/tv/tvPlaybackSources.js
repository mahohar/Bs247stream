import { base44 } from "@/api/base44Client";

export function guessTvFormat(url) {
  const path = new URL(url).pathname.toLowerCase();
  if (/\.m3u8?$/.test(path)) return "hls";
  if (/\.(ts|m2ts)$/.test(path)) return "mpegts";
  if (/\.flv$/.test(path)) return "flv";
  if (/\.(mp4|webm|ogg)$/.test(path)) return "native";
  return "auto";
}

export function buildTvSources(channel) {
  const streams = [channel, ...(channel.mirrors || [])];
  const seen = new Set();
  return streams.flatMap((stream) => {
    if (!stream.url || seen.has(stream.url)) return [];
    seen.add(stream.url);
    const source = { original: stream.url, proxyUrl: stream.proxyUrl, format: guessTvFormat(stream.url) };
    const attempts = [];
    // A working HTTPS origin avoids relay latency and relay-location restrictions.
    if (stream.url.startsWith("https:") || window.location.protocol === "http:") {
      attempts.push({ ...source, url: stream.url, delivery: "direct" });
    }
    if (stream.proxyUrl) attempts.push({ ...source, url: stream.proxyUrl, delivery: "relay" });
    return attempts;
  });
}

export async function inspectTvSource(source) {
  if (!source.proxyUrl) return { format: source.format };
  const params = new URL(source.proxyUrl).searchParams;
  try {
    const response = await base44.functions.invoke("tvProxy", { action: "inspect", u: params.get("u"), s: params.get("s") });
    return response.data || { format: source.format };
  } catch {
    // A relay-location failure does not prove the source fails in the viewer's location.
    return { format: source.format };
  }
}