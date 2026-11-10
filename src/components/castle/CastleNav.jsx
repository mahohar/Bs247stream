import { Link, useLocation } from "react-router-dom";

const NAV = [
  { to: "/castle", label: "Home" },
  { to: "/castle/movies", label: "Movies" },
  { to: "/castle/series", label: "Series" },
  { to: "/castle/anime", label: "Anime" },
];

export default function CastleNav() {
  const { pathname } = useLocation();
  const active = (to) => (to === "/castle" ? pathname === "/castle" || pathname.startsWith("/castle/watch") : pathname.startsWith(to));

  return (
    <header className="sticky top-14 z-30 -mx-4 mb-4 border-b border-white/[0.06] bg-background/90 px-4 backdrop-blur sm:top-16 sm:-mx-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 py-2.5">
        <nav className="-mx-1 flex flex-1 items-center gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors sm:text-xs ${
                active(item.to)
                  ? "bg-accent/15 text-accent"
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