import { Link, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { TAB_LINKS } from "@/lib/navLinks";
import { tabTarget } from "@/lib/tabStack";

export default function MobileTabBar({ onMenu }) {
  const { pathname } = useLocation();
  const isActive = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <nav className="fixed inset-x-0 bottom-0 z-[100] select-none border-t border-white/[0.07] bg-background/95 backdrop-blur-xl sm:hidden">
      <div className="mx-auto flex max-w-md items-end justify-between px-3 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5">
        {TAB_LINKS.map((tab) =>
          tab.primary ? (
            <Link
              key={tab.to}
              to={tabTarget(tab.to, pathname)}
              className="flex flex-1 flex-col items-center gap-1 pb-0.5"
            >
              <span
                className={`-mt-4 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground transition-transform ${
                  isActive(tab.to) ? "scale-105 neu-glow" : "neu-soft"
                }`}
              >
                <tab.icon className="h-5 w-5" />
              </span>
              <span className={`text-[10px] font-semibold ${isActive(tab.to) ? "text-primary" : "text-muted-foreground"}`}>
                {tab.label}
              </span>
            </Link>
          ) : (
            <Link
              key={tab.to}
              to={tabTarget(tab.to, pathname)}
              className="flex flex-1 flex-col items-center gap-1 py-1.5"
            >
              <tab.icon className={`h-[18px] w-[18px] ${isActive(tab.to) ? "text-primary" : "text-muted-foreground"}`} />
              <span className={`text-[10px] font-semibold ${isActive(tab.to) ? "text-primary" : "text-muted-foreground"}`}>
                {tab.label}
              </span>
            </Link>
          )
        )}
        <button
          type="button"
          onClick={onMenu}
          className="flex flex-1 flex-col items-center gap-1 py-1.5"
        >
          <Menu className="h-[18px] w-[18px] text-muted-foreground" />
          <span className="text-[10px] font-semibold text-muted-foreground">Menu</span>
        </button>
      </div>
    </nav>
  );
}