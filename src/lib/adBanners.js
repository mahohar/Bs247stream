import { base44 } from "@/api/base44Client";

// Enabled ads ek hi baar load hote hain, phir sabhi slots share karte hain
let cache = null;
let inflight = null;

export function loadEnabledBanners() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = base44.entities.AdBanner.filter({ enabled: true }, { sort: "-created_date", limit: 50 })
      .then((page) => {
        const list = Array.isArray(page) ? page : page.items || [];
        cache = list.filter((b) => (b.mode === "code" ? !!b.code : !!b.image_url));
        return cache;
      })
      .catch(() => {
        inflight = null;
        return [];
      });
  }
  return inflight;
}

// Ek page par same ad do baar na aaye
const shown = new Set();

// Auto-select: us placement ka ad, warna koi bhi enabled ad — slot khaali nahi rehta
export function pickBanner(list, placement) {
  const usable = list && list.length ? list : [];
  if (!usable.length) return null;

  const fresh = usable.filter((b) => !shown.has(b.id));
  const pool = fresh.length ? fresh : usable;

  // Pehle isi placement ka ad, phir "all pages" wale ads, phir koi bhi enabled ad
  const exact = pool.filter((b) => b.placement === placement);
  const globalAds = pool.filter((b) => String(b.placement || "").startsWith("global_"));
  const candidates = exact.length ? exact : globalAds.length ? globalAds : pool;

  const idx = Math.floor(Date.now() / 60000) % candidates.length;
  const chosen = candidates[idx];
  shown.add(chosen.id);
  return chosen;
}