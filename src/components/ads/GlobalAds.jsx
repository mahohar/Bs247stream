import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import BannerSlot from "@/components/home/BannerSlot";
import { loadEnabledBanners, pickBanner } from "@/lib/adBanners";

const HIDDEN_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password", "/mfa", "/setup", "/admin", "/admin-console", "/analytics", "/ad-settings", "/oauth"];

export default function GlobalAds({ placement = "global_top" }) {
  const [banner, setBanner] = useState(null);
  const { pathname } = useLocation();
  const hidden = HIDDEN_ROUTES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (hidden) return;
    let alive = true;
    setBanner(null);
    const refresh = () => loadEnabledBanners().then((list) => {
      if (alive) setBanner(pickBanner(list, placement, pathname));
    }).catch(() => { if (alive) setBanner(null); });
    refresh();
    window.addEventListener("bs247:banners-changed", refresh);
    return () => { alive = false; window.removeEventListener("bs247:banners-changed", refresh); };
  }, [placement, pathname, hidden]);

  if (hidden || !banner) return null;
  const wrap = placement === "global_bottom"
    ? "mx-auto w-full min-w-0 max-w-3xl px-3 pt-4 sm:px-4"
    : "mx-auto w-full min-w-0 max-w-3xl px-3 pt-3 sm:px-4";
  return <div className={wrap} data-banner-placement={placement}><BannerSlot key={banner.id} banner={banner} /></div>;
}