import { base44 } from "@/api/base44Client";
import { adCodeDetails } from "@/lib/adPresets";
import { warmAdConnections } from "@/components/ads/adConnections";

const CACHE_MS = 60000;
let cache = null;
let cachedAt = 0;
let inflight = null;
let generation = 0;

export function invalidateBanners() {
  generation += 1;
  cache = null;
  inflight = null;
  window.dispatchEvent(new Event("bs247:banners-changed"));
}

export function peekEnabledBanners() {
  return cache && Date.now() - cachedAt < CACHE_MS ? cache : null;
}

export function loadEnabledBanners() {
  if (peekEnabledBanners()) return Promise.resolve(cache);
  if (!inflight) {
    const version = generation;
    const request = base44.entities.AdBanner.filter({ enabled: true }, { sort: "-created_date", limit: 100 })
      .then((page) => {
        const list = Array.isArray(page) ? page : page.items || [];
        const usable = list.filter((b) => b.mode === "code" ? !!b.code : !!b.image_url);
        warmAdConnections(usable.map((b) => b.mode === "code" ? adCodeDetails(b.code).scriptUrl : b.image_url));
        if (version === generation) { cache = usable; cachedAt = Date.now(); }
        return usable;
      });
    inflight = request;
    request.finally(() => { if (inflight === request) inflight = null; }).catch(() => {});
  }
  return inflight;
}

// Rotation never borrows an ad from another placement.
export function pickBanner(list, placement, route = "") {
  const candidates = (list || []).filter((b) => b.enabled !== false && b.placement === placement);
  if (!candidates.length) return null;
  const offset = Array.from(route).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return candidates[(Math.floor(Date.now() / 60000) + offset) % candidates.length];
}