import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Ticket } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { ensureIdentity } from "@/lib/deviceIdentity";

const NAV = [
  { to: "/plex", label: "Home" },
  { to: "/plex/movies", label: "Movies" },
  { to: "/plex/series", label: "Series" },
  { to: "/plex/anime", label: "Anime" },
  { to: "/plex/otts", label: "OTT" },
  { to: "/plex/library", label: "Library" },
];

// Section nav only — brand TopBar me already hai, isliye yahan dobara nahi
export default function PlexHeader() {
  const { pathname } = useLocation();
  const [credits, setCredits] = useState(null);

  useEffect(() => {
    let alive = true;
    ensureIdentity()
      .then((identity) =>
        base44.functions.invoke("credits", { action: "me", device_id: identity.device_id })
      )
      .then((res) => {
        if (alive) setCredits(Number(res.data?.credits) || 0);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  const isActive = (to) => (to === "/plex" ? pathname === "/plex" : pathname.startsWith(to));

  return (
    <header className="relative z-30 -mx-4 mb-5 border-b border-white/[0.06] bg-background/95 px-4 backdrop-blur sm:sticky sm:top-16 sm:-mx-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 py-2">
        <nav className="-mx-1 flex flex-1 items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors sm:px-3.5 sm:text-xs ${
                isActive(item.to)
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-white/[0.06] hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {credits != null && (
          <Link
            to="/account"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-600 sm:px-3 sm:text-[11px] dark:text-emerald-300"
          >
            <Ticket className="h-3.5 w-3.5" />
            {credits} free
          </Link>
        )}
      </div>
    </header>
  );
}