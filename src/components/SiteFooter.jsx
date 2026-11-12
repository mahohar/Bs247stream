import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { Image } from "@/components/ui/image";
import { BRAND_LOGO } from "@/components/layout/BrandMark";

const YEAR = new Date().getFullYear();

const COLUMNS = [
  {
    title: "Discover",
    links: [
      { to: "/", label: "Home" },
      { to: "/plex", label: "Plex hub" },
      { to: "/plex/movies", label: "Movies" },
      { to: "/plex/series", label: "Series" },
      { to: "/plex/anime", label: "Anime" },
      { to: "/plex/otts", label: "OTT platforms" },
    ],
  },
  {
    title: "Library",
    links: [
      { to: "/plex/library", label: "My library" },
      { to: "/files", label: "File search" },
      { to: "/stream", label: "Stream" },
      { to: "/terabox", label: "TeraBox" },
    ],
  },
  {
    title: "More",
    links: [
      { to: "/blog", label: "Blog" },
      { to: "/help", label: "Help" },
      { to: "/earn", label: "Earn credits" },
      { to: "/referral-dashboard", label: "Free unlocks" },
      { to: "/referral-activity", label: "Referral activity" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="mt-4 border-t border-white/[0.06] bg-background/50">
      <div className="mx-auto w-full max-w-6xl px-4 pb-6 pt-10 sm:px-6 sm:pb-12 sm:pt-12">
        <div className="grid gap-8 sm:grid-cols-[1.2fr_2fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl neu-soft">
                <Image src={BRAND_LOGO} alt="Bs247" fittingType="fill" className="h-10 w-10" />
              </span>
              <span className="font-heading text-base font-semibold tracking-tight">Bs247</span>
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Bs247 — movies, series, file search and link unlock in one calm dark place.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/files"
                className="rounded-full bg-card px-3.5 py-2 text-[11px] font-semibold text-foreground/80 neu-soft transition-colors hover:text-primary"
              >
                File index
              </Link>
              <Link
                to="/stream"
                className="rounded-full bg-card px-3.5 py-2 text-[11px] font-semibold text-foreground/80 neu-soft transition-colors hover:text-primary"
              >
                Stream
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <h2 className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">
                  {col.title}
                </h2>
                <ul className="mt-2.5 space-y-1.5">
                  {col.links.map((l) => (
                    <li key={l.to}>
                      <Link
                        to={l.to}
                        className="text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-card/60 p-4 neu-inset">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Copyright</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              © {YEAR} Bs247. All rights reserved. The Bs247 name, logo, layout and site code belong
              to their respective owner and may not be copied or reused without permission. Movie and series
              titles, posters, ratings and descriptions belong to their original copyright holders and are
              shown here for identification purposes only.
            </p>
          </div>

          <div className="rounded-2xl bg-card/60 p-4 neu-inset">
            <h2 className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Disclaimer
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              We do not host, upload, store or transmit any files on this website. This site only shows an
              index of file names and public movie information; every file stays on the third-party platform
              that owns it (such as Telegram) and is delivered by that platform. We do not encourage or
              support piracy, and we are not affiliated with Telegram, TMDB or any streaming provider. If you
              are a rights holder and want a listing removed, message the bot admin and it will be deleted.
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-col gap-2 border-t border-white/[0.06] pt-5 text-[11px] sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">Bs247 · unlock gateway + file index</p>
          <p className="text-muted-foreground/70">Built for phones first</p>
        </div>
      </div>
    </footer>
  );
}