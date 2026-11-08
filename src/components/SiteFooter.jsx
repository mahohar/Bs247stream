import { Link } from "react-router-dom";
import { Sparkles, FolderOpen, Film, ShieldCheck } from "lucide-react";

const YEAR = new Date().getFullYear();

export default function SiteFooter() {
  return (
    <footer className="mt-4 border-t border-white/[0.07] bg-background/60">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              TeleFilter
            </p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              One bot, two front-ends. Open whichever you prefer.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/files"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              <FolderOpen className="h-3.5 w-3.5" /> Version 2.0
            </Link>
            <Link
              to="/stream"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-accent/50 hover:text-accent"
            >
              <Film className="h-3.5 w-3.5" /> Version 3.0
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className="neon-card p-4">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-foreground">Copyright</h2>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              © {YEAR} TeleFilter. All rights reserved. The TeleFilter name, logo, layout and site code belong
              to their respective owner and may not be copied or reused without permission. Movie and series
              titles, posters, ratings and descriptions belong to their original copyright holders and are
              shown here for identification purposes only.
            </p>
          </div>

          <div className="neon-card p-4">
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

        <div className="mt-7 flex flex-col gap-3 border-t border-white/[0.07] pt-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/" className="font-medium text-muted-foreground transition-colors hover:text-foreground">Home</Link>
            <Link to="/files" className="font-medium text-muted-foreground transition-colors hover:text-foreground">Files</Link>
            <Link to="/stream" className="font-medium text-muted-foreground transition-colors hover:text-foreground">Stream</Link>
            <Link to="/plex" className="font-medium text-muted-foreground transition-colors hover:text-foreground">Plex</Link>
            <Link to="/terabox" className="font-medium text-muted-foreground transition-colors hover:text-foreground">TeraBox</Link>
            <Link to="/terabox-data" className="text-[10px] tracking-wide text-muted-foreground transition-colors hover:text-foreground">3.5</Link>
            <Link to="/blog" className="font-medium text-muted-foreground transition-colors hover:text-foreground">Blog</Link>
            <Link to="/help" className="font-medium text-muted-foreground transition-colors hover:text-foreground">Help</Link>
          </div>
          <p className="text-muted-foreground">TeleFilter · Unlock gateway + file index</p>
        </div>
      </div>
    </footer>
  );
}