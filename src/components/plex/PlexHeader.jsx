import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Ticket } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import { BRAND_LOGO } from "@/components/layout/BrandMark";

const NAV = [
  { to: "/plex", label: "Home" },
  { to: "/plex/movies", label: "Movies" },
  { to: "/plex/series", label: "Series" },
  { to: "/plex/anime", label: "Anime" },
  { to: "/plex/otts", label: "OTT" },
  { to: "/plex/library", label: "Library" },
];

export default function PlexHeader() {
  const { pathname } = useLocation();
  const [credits, setCredits] = useState(null);

  useEffect(() => {
    base44.functions
      .invoke("referral", { action: "me" })
      .then((res) => {
        const d = res.data || {};
        setCredits(d.logged_in ? d.balance || 0 : null);
      })
      .catch(() => {});
  }, [pathname]);

  const isActive = (to) => (to === "/plex" ? pathname === "/plex" : pathname.startsWith(to));

  return (
    <header className="sticky top-14 z-30 -mx-4 mb-4 border-b border-white/[0.06] bg-background/90 px-4 backdrop-blur sm:top-16 sm:-mx-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 py-3">
        <Link to="/plex" className="flex shrink-0 items-center gap-2">
          <span className="grid h-8 w-8 place-items-center overflow-hidden rounded-lg bg-card neu-soft">
            <Image src={BRAND_LOGO} alt="bs247" fittingType="fit" className="h-5 w-5" />
          </span>
          <span className="font-heading text-sm font-semibold tracking-tight">bs247</span>
        </Link>

        {credits != null && (
          <Link
            to="/referral-dashboard"
            className="order-2 ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 sm:order-3"
          >
            <Ticket className="h-3.5 w-3.5" />
            {credits} free
          </Link>
        )}

        <nav className="-mx-1 order-3 flex w-full items-center gap-1 overflow-x-auto pb-0.5 sm:order-2 sm:mx-0 sm:w-auto sm:flex-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors sm:text-xs ${
                isActive(item.to)
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}