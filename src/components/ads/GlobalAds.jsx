import { useLocation } from "react-router-dom";
import BannerSlot from "@/components/home/BannerSlot";
import useBannerSlots from "@/components/ads/useBannerSlots";

const HIDDEN_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password", "/mfa", "/setup", "/admin", "/admin-console", "/analytics", "/ad-settings", "/oauth"];

export default function GlobalAds({ placement = "global_top" }) {
  const { pathname } = useLocation();
  const hidden = HIDDEN_ROUTES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const slots = useBannerSlots([placement], pathname, !hidden);
  const banner = slots[placement];

  if (hidden || !banner) return null;
  const wrap = placement === "global_bottom"
    ? "mx-auto w-full min-w-0 max-w-3xl px-3 pt-4 sm:px-4"
    : "mx-auto w-full min-w-0 max-w-3xl px-3 pt-3 sm:px-4";
  return <div className={wrap} data-banner-placement={placement}><BannerSlot key={banner.id} banner={banner} /></div>;
}