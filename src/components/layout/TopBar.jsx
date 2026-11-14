import { Link } from "react-router-dom";
import { Menu, Search, Heart, User, Send } from "lucide-react";
import BrandMark from "@/components/layout/BrandMark";
import LiveVisitors from "@/components/LiveVisitors";

export default function TopBar({ onMenu, botUsername, visible = true }) {
  const botHref = botUsername ? `https://t.me/${botUsername}` : "/#bot";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[100] border-b border-white/[0.06] bg-background/95 pt-[var(--safe-top)] shadow-[0_10px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-transform duration-300 ease-out ${
        visible ? "translate-y-0" : "-translate-y-full"
      } sm:translate-y-0`}
    >
      <div className="mx-auto flex h-14 w-full max-w-6xl select-none items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open menu"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary text-foreground/80 neu-soft transition-colors hover:text-primary sm:h-10 sm:w-10"
        >
          <Menu className="h-4 w-4" />
        </button>

        <BrandMark />

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <LiveVisitors compact className="hidden min-[380px]:inline-flex" />
          <Link
            to="/files"
            aria-label="Search files"
            className="grid h-9 w-9 place-items-center rounded-xl bg-secondary text-muted-foreground neu-soft transition-colors hover:text-primary sm:h-10 sm:w-10"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            to="/plex/library"
            aria-label="My library"
            className="hidden h-10 w-10 place-items-center rounded-xl bg-secondary text-muted-foreground neu-soft transition-colors hover:text-primary sm:grid"
          >
            <Heart className="h-4 w-4" />
          </Link>
          <Link
            to="/account"
            aria-label="My ID and credits"
            className="grid h-9 w-9 place-items-center rounded-xl bg-secondary text-muted-foreground neu-soft transition-colors hover:text-primary sm:h-10 sm:w-10"
          >
            <User className="h-4 w-4" />
          </Link>
          <a
            href={botHref}
            target={botUsername ? "_blank" : undefined}
            rel="noopener noreferrer"
            className="ml-1 hidden shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground neu-glow transition-transform hover:scale-[1.03] sm:inline-flex"
          >
            <Send className="h-3.5 w-3.5" /> Bot
          </a>
        </div>
      </div>
    </header>
  );
}