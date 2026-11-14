import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import BannerSlot from "@/components/home/BannerSlot";
import { loadEnabledBanners, pickBanner } from "@/lib/adBanners";

const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password", "/mfa", "/setup"];

// Har page par automatically ek ad — admin panel se "All pages" placement chuno,
// warna enabled ads apne aap rotate hote hain.
export default function GlobalAds({ placement = "global_top" }) {
  const [banner, setBanner] = useState(null);
  const { pathname } = useLocation();
  const hidden = AUTH_ROUTES.some((p) => pathname.startsWith(p));

  useEffect(() => {
    let alive = true;
    loadEnabledBanners().then((list) => {
      if (alive) setBanner(pickBanner(list, placement));
    });
    return () => {
      alive = false;
    };
  }, [placement]);

  if (hidden || !banner) return null;

  const wrap = placement === "global_bottom" ? "mx-auto w-full max-w-3xl px-3 pb-24 pt-2 sm:pb-6" : "mx-auto w-full max-w-3xl px-3 pt-3";

  return (
    <div className={wrap}>
      <BannerSlot banner={banner} />
    </div>
  );
}