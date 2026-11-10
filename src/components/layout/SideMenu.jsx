import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { X, Send, ArrowUpRight } from "lucide-react";
import { NAV_GROUPS } from "@/lib/navLinks";
import BrandMark from "@/components/layout/BrandMark";
import { useAuth } from "@/lib/AuthContext";
import ThemePicker from "@/components/layout/ThemePicker";

export default function SideMenu({ open, onClose, botUsername }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const groups = NAV_GROUPS.filter((group) => !group.adminOnly || isAdmin);

  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));
  const botHref = botUsername ? `https://t.me/${botUsername}` : "/#bot";

  return (
    <div className={`fixed inset-0 z-[105] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />
      <aside
        className={`absolute left-0 top-0 flex h-full w-[86%] max-w-[340px] flex-col bg-card shadow-[18px_0_60px_-20px_rgba(0,0,0,0.85)] transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 pb-4 pt-[calc(var(--safe-top)+1rem)]">
          <BrandMark onClick={onClose} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid h-9 w-9 place-items-center rounded-xl bg-secondary text-muted-foreground neu-soft transition-colors hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overscroll-contain px-3 py-4">
          {groups.map((group) => (
            <div key={group.title} className="mb-5 last:mb-0">
              <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isActive(item.to);
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        onClick={onClose}
                        className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-[13px] font-medium transition-colors ${
                          active
                            ? "bg-primary/[0.12] text-primary neu-inset"
                            : "text-foreground/75 hover:bg-white/[0.05] hover:text-foreground"
                        }`}
                      >
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${
                            active ? "bg-primary/15 text-primary" : "bg-white/[0.04] text-muted-foreground"
                          }`}
                        >
                          <item.icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <ThemePicker />

        <div className="border-t border-white/[0.06] p-3">
          <a
            href={botHref}
            target={botUsername ? "_blank" : undefined}
            rel="noopener noreferrer"
            onClick={botUsername ? onClose : undefined}
            className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-3 text-[13px] font-semibold text-primary-foreground"
          >
            <span className="inline-flex items-center gap-2">
              <Send className="h-3.5 w-3.5" /> Open Telegram bot
            </span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">Bs247 · unlock gateway</p>
        </div>
      </aside>
    </div>
  );
}