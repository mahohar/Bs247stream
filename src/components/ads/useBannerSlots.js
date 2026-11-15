import { useEffect, useMemo, useState } from "react";
import { loadEnabledBanners, peekEnabledBanners, pickBanner } from "@/lib/adBanners";

export default function useBannerSlots(placements, route = "", enabled = true) {
  const [banners, setBanners] = useState(() => peekEnabledBanners() || []);
  const placementKey = placements.join("|");
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const refresh = () => loadEnabledBanners().then((list) => {
      if (active) setBanners(list);
    });
    refresh();
    window.addEventListener("bs247:banners-changed", refresh);
    return () => { active = false; window.removeEventListener("bs247:banners-changed", refresh); };
  }, [enabled]);
  return useMemo(() => Object.fromEntries(placementKey.split("|").map((placement) => [
    placement, pickBanner(banners, placement, route),
  ])), [banners, placementKey, route]);
}