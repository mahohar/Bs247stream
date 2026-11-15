import { useEffect, useRef } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";

function clock(seconds) {
  const s = Math.max(0, Math.ceil(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const STEPS = [
  "Tap “Open offer link” — the offer page opens in a new tab.",
  "Complete every step or stage written on that offer page.",
  "Come back here and wait — the check keeps running in the background.",
];

const HEAD = {
  idle: { title: "Open the offer link to start", icon: ExternalLink },
  stage1: { title: "Step 1 running — keep the offer page open", icon: Timer },
  stage2: { title: "Your offer task is not verified", icon: AlertTriangle },
  ready: { title: "Visit verified — claim your credit", icon: CheckCircle2 },
};

// Adsterra (aur aise sponsor) links apne iframe me khul hi nahi sakte — wo framing
// block karte hain. Isliye page naye tab me khulta hai; instructions, timer aur
// claim yahan browser section me chalta hai.
export default function OfferBrowser({
  open,
  title,
  url,
  phase = "idle",
  stageSeconds = 60,
  secondsLeft = 0,
  credits = 1,
  busy,
  note,
  onOpenLink,
  onClaim,
  onClose,
}) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (!open || !url) return null;

  const head = HEAD[phase] || HEAD.idle;
  const Icon = head.icon;
  const ready = phase === "ready";
  const progress =
    phase === "stage1" && stageSeconds > 0
      ? Math.min(100, Math.round(((stageSeconds - secondsLeft) / (stageSeconds * 2)) * 100))
      : ready
        ? 100
        : 0;

  const chip =
    phase === "stage1"
      ? clock(secondsLeft)
      : phase === "stage2"
        ? "Verifying"
        : ready
          ? "Verified"
          : "Not started";

  const claimLabel = ready
    ? `Claim ${credits} credit`
    : phase === "stage2"
      ? "Verifying your task…"
      : phase === "stage1"
        ? `Keep the page open — ${secondsLeft}s`
        : "Open the offer link first";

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
              : phase === "stage2"
                ? "border border-amber-400/40 bg-amber-400/10 text-amber-300"
                : "border border-primary/30 bg-primary/10 text-primary"
          }`}
        >
          <Timer className="h-3 w-3" /> {chip}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-5 sm:px-8 sm:py-8">
        <div className="mx-auto w-full max-w-lg space-y-4">
          <div className="flex items-start gap-3">
            <span
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl sm:h-12 sm:w-12 ${
                phase === "stage2"
                  ? "bg-amber-400/10 text-amber-300"
                  : ready
                    ? "bg-emerald-400/10 text-emerald-300"
                    : "bg-primary/10 text-primary"
              }`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-snug sm:text-base">{head.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                {phase === "idle" &&
                  "The timer starts the moment you open the offer link, so open it first and then work on the offer."}
                {phase === "stage1" &&
                  "Stay on the offer page and finish its steps. Do not close this app — the timer keeps checking here."}
                {phase === "stage2" &&
                  "Finish the remaining process on the offer page and tap the offer link again. This 60 second check runs in the background, so no countdown is shown."}
                {ready && "Everything checks out on our server. Collect your credit now."}
              </p>
            </div>
          </div>

          <ol className="space-y-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5 sm:p-4">
            {STEPS.map((step, i) => (
              <li key={i} className="flex gap-2.5 text-[12px] leading-relaxed text-foreground/85 sm:text-[13px]">
                <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>

          {phase === "stage1" && (
            <div className="rounded-2xl border border-primary/30 bg-primary/[0.07] p-4 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary/80">Step 1 of 2</p>
              <p className="mt-1 font-heading text-3xl font-semibold tabular-nums text-primary">
                {secondsLeft}s
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">Keep the offer page open</p>
            </div>
          )}

          {phase === "stage2" && (
            <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                <AlertTriangle className="h-3 w-3" /> Verification pending
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-amber-200">
                Your offer task is not verified yet. Complete the process shown on the offer page, then open the
                offer link again from here. Nothing more is needed — the background check finishes on its own.
              </p>
            </div>
          )}

          {ready && (
            <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                <CheckCircle2 className="h-3 w-3" /> Verified
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-200">
                Visit time confirmed. Claim your credit below — this offer then locks for 60 minutes.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenLink}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-xs font-semibold text-foreground/90 transition-colors hover:border-primary/40 hover:text-primary sm:text-sm"
          >
            <ArrowUpRight className="h-4 w-4" />
            {phase === "idle" ? "Open offer link" : "Open offer link again"}
          </button>
        </div>
      </div>

      <footer className="border-t border-white/10 bg-card px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:pt-4">
        <div className="mx-auto w-full max-w-lg">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          {note && (
            <p role="status" className="mt-2 text-[11px] leading-relaxed text-amber-300">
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
            {claimLabel}
          </button>

          <p className="mt-1.5 flex items-center justify-center gap-1.5 text-center text-[10px] text-muted-foreground">
            <ShieldCheck className="h-3 w-3" /> Server-checked time. This does not verify an ad click.
          </p>
        </div>
      </footer>
    </div>
  );
}