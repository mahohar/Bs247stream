import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Coins, Loader2, ShieldCheck, Timer, X } from "lucide-react";

// Offer page ko app ke andar browser jaisa dikhata hai + timer.
// Bahut se offer pages iframe block karte hain — us case me new tab fallback.
const BLOCK_AFTER_MS = 9000;

function clock(seconds) {
  const s = Math.max(0, Math.ceil(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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
  onOpenTab,
}) {
  const [loaded, setLoaded] = useState(false);
  const [waited, setWaited] = useState(false);
  // Timer har second re-render karta hai — isliye close handler ref me rakhte hain,
  // warna iframe ka load state baar baar reset ho jata.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    setLoaded(false);
    setWaited(false);
    const timer = setTimeout(() => setWaited(true), BLOCK_AFTER_MS);
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, url]);

  if (!open || !url) return null;

  const ready = secondsLeft <= 0;
  const progress = totalSeconds > 0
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
      <header className="flex items-center gap-2 border-b border-white/10 bg-card/95 px-3 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] backdrop-blur">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close offer"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.06] text-foreground/80 transition-colors hover:text-primary"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold leading-tight">{title}</p>
          <p className="truncate text-[10px] text-muted-foreground">{host}</p>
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

      <div className="relative flex-1 overflow-hidden bg-slate-950">
        <iframe
          key={url}
          src={url}
          title={title}
          onLoad={() => setLoaded(true)}
          referrerPolicy="no-referrer-when-downgrade"
          allow="clipboard-write; encrypted-media; fullscreen"
          className="h-full w-full border-0 bg-white"
        />

        {!loaded && !waited && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-background">
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <p className="text-[11px]">Opening the offer page…</p>
            </div>
          </div>
        )}

        {waited && !loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background px-6 text-center">
            <p className="text-sm font-semibold">This page did not open here</p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Some offer pages block being shown inside another site. Open it in a new tab — the same timer keeps
              running and you can claim from here afterwards.
            </p>
            <button
              type="button"
              onClick={onOpenTab}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground"
            >
              <ArrowUpRight className="h-3.5 w-3.5" /> Open in new tab
            </button>
          </div>
        )}
      </div>

      <footer className="border-t border-white/10 bg-card px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto w-full max-w-3xl">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Timer className="h-3 w-3" />
              {ready ? "Visit time complete" : `${clock(secondsLeft)} left on this page`}
            </span>
            <button
              type="button"
              onClick={onOpenTab}
              className="inline-flex items-center gap-1 font-semibold text-primary transition-opacity hover:opacity-80"
            >
              <ArrowUpRight className="h-3 w-3" /> Open in new tab
            </button>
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
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Coins className="h-4 w-4" />
            )}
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