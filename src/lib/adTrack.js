import { base44 } from "@/api/base44Client";

const seenKey = (id) => `bs_ad_seen_${id}`;

// Ek banner ka impression ek session me ek hi baar — counters realistic rehte hain.
export function trackImpression(id) {
  if (!id) return;
  try {
    if (sessionStorage.getItem(seenKey(id))) return;
    sessionStorage.setItem(seenKey(id), "1");
  } catch (e) {}
  base44.functions
    .invoke("siteAnalytics", { action: "ad", banner_id: id, kind: "impression" })
    .catch(() => {});
}

export function trackClick(id) {
  if (!id) return;
  base44.functions
    .invoke("siteAnalytics", { action: "ad", banner_id: id, kind: "click" })
    .catch(() => {});
}

export function ctrOf(impressions, clicks) {
  const views = Number(impressions) || 0;
  const hits = Number(clicks) || 0;
  if (!views) return 0;
  return Math.round((hits / views) * 1000) / 10;
}