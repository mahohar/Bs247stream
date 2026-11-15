import { useEffect, useRef } from "react";
import { ArrowUpRight, Coins, ExternalLink, Loader2, ShieldCheck, Timer, X } from "lucide-react";

// Adsterra (aur aise sponsor) links ka page apne iframe me khul hi nahi sakta —
// wo X-Frame-Options / CSP se framing block karte hain. Isliye offer page
// alag tab me khulta hai (top-level navigation) aur timer + claim yahin chalta hai.
function clock(seconds) {
  const s = Math.max(0, Math.ceil(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Popup block / WebView me window.open kuch nahi karta — tab seedha navigate karte hain
function openOffer(url) {
  let win = null;
  try {
    win = window.open(url, "_blank", "noopener,noreferrer");
  } catch (e) {
    win = null;
  }
  if (!win) window.location.href = url;
}

export default function OfferBrowser({
  open,
  title,
  url,
  totalSeconds = 30,
  secondsLeft = 0,
  credits = 1,
  busy,
  note,
  onClaim,
  onClose,
}) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const autoOpened = useRef("");

  useEffect(() => {
    if (!open || !url) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Ek baar khud kholne ki koshish — block ho jaye to neeche button hai
    if (autoOpened.current !== url) {
      autoOpened.current = url;
      try {
        window.open(url, "_blank", "noopener,noreferrer");
      } catch (e) {
        /* button se khul jayega */
      }
    }

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, url]);

  if (!open || !url) return null;

  const ready = secondsLeft <= 0;
  const progress =
    totalSeconds > 0
      ? Math.min(100, Math.round(((totalSeconds - secondsLeft) / totalSeconds) * 100))
      : 100;

  let host = "Offer page";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    host = "Offer page";
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col bg-background"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} offer`}
    >
      <header className="flex items-center gap-2 border-b border-white/10 bg-card/95 px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur sm:gap-3 sm:px-5 sm:py-3">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close offer"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.06] text-foreground/80 transition-colors hover:text-primary sm:h-9 sm:w-9"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight sm:text-sm">{title}</p>
          <p className="truncate text-[10px] text-muted-foreground sm:text-[11px]">{host}</p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums ${
            ready
              ? "border border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
              : "border border-primary/30 bg-primary/10 text-primary"
          }`}
        >
          <Timer className="h-3 w-3" /> {clock(secondsLeft)}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-5 py-8 text-center sm:gap-5 sm:px-10 sm:py-12">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary sm:h-16 sm:w-16">
          <ExternalLink className="h-6 w-6 sm:h-7 sm:w-7" />
        </span>
        <div className="space-y-1.5 sm:max-w-lg sm:space-y-2">
          <p className="text-sm font-semibold sm:text-base">Offer page alag tab me khul gaya hai</p>
          <p className="mx-auto max-w-xs text-xs leading-relaxed text-muted-foreground sm:max-w-sm sm:text-[13px]">
            Sponsor page ko is app ke andar nahi dikhaya ja sakta, isliye wo naye tab me khulta hai. Wahan
            thodi der rukiye, phir yahan aakar credit claim kijiye.
          </p>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            e.preventDefault();
            openOffer(url);
          }}
          className="inline-flex w-full max-w-xs items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:w-auto sm:px-5 sm:text-sm"
        >
          <ArrowUpRight className="h-3.5 w-3.5" /> Offer page phir se kholo
        </a>
      </div>

      <footer className="border-t border-white/10 bg-card px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto w-full max-w-3xl">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Timer className="h-3 w-3" />
              {ready ? "Visit time complete" : `${clock(secondsLeft)} left`}
            </span>
            <span className="text-muted-foreground/70">Timer app me chal raha hai</span>
          </div>

          {note && (
            <p role="status" className="mt-1.5 text-[11px] leading-relaxed text-amber-300">
              {note}
            </p>
          )}

          <button
            type="button"
            onClick={onClaim}
            disabled={!ready || busy}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50 sm:py-3.5"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />}
            {ready ? `Claim ${credits} credit` : `Wait ${clock(secondsLeft)} to claim`}
          </button>

          <p className="mt-1.5 flex items-center justify-center gap-1.5 text-center text-[10px] text-muted-foreground">
            <ShieldCheck className="h-3 w-3" /> Server-checked visit time. This does not verify an ad click.
          </p>
        </div>
      </footer>
    </div>
  );
}