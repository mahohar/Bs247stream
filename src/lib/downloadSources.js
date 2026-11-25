import { base44 } from "@/api/base44Client";

const EMPTY = { providers: [], items: [], counts: {} };
const ORDER = { "4K": 0, "1080p": 1, "720p": 2, "480p": 3, "": 4 };

// Nxsha node key rotate ho jaye to MovieLinkBD ka original index backup source hai.
export async function getCineDownloads({ title, season = 1, episode = 1, type = "movie" }) {
  const name = String(title || "").trim();
  if (!name) return EMPTY;

  const found = await base44.functions.invoke("cineSource", { action: "title", q: name });
  const match = found?.data || {};
  const path = match.mode === "scraper" ? match.path : "";
  if (!path) return EMPTY;

  const res = await base44.functions.invoke("cineSource", { action: "details", path });
  const data = res?.data || {};
  let files = Array.isArray(data.files) ? data.files : [];

  if (type === "tv") {
    const exact = files.filter(
      (f) => Number(f.season) === Number(season) && Number(f.episode) === Number(episode)
    );
    const sameSeason = files.filter((f) => Number(f.season) === Number(season));
    if (exact.length) files = exact;
    else if (sameSeason.length) files = sameSeason;
  }

  const items = files
    .filter((f) => f && f.url)
    .map((f, index) => ({
      id: `mlbd-${index}`,
      provider: "MovieLinkBD",
      url: f.url,
      label: f.label || `${f.quality || "File"}${f.size ? ` · ${f.size}` : ""}`,
      quality: f.quality || "",
      size: f.size || "",
    }))
    .sort((a, b) => (ORDER[a.quality] ?? 4) - (ORDER[b.quality] ?? 4));

  if (!items.length) return EMPTY;
  return {
    providers: [{ id: "mlbd", name: "MovieLinkBD", quality: "Auto", status: "up" }],
    items,
    counts: { providers: 1, links: items.length, working: 1 },
  };
}