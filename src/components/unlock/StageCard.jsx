import { MousePointerClick, CheckCircle2, Clock, Lock, Loader2, ArrowRight } from "lucide-react";
import AdVerifyPanel from "@/components/unlock/AdVerifyPanel";

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function StageCard({
  step,
  title,
  links,
  seconds,
  remaining,
  started,
  clicks,
  phase = "idle",
  onOpen,
  onComplete,
  completing,
  waiting,
  error,
  children,
}) {
  const allClicked = links.length === 0 || links.every((_, i) => clicks.includes(i));
  const timerDone = remaining <= 0;
  const failed = phase === "failed";
  const retrying = phase === "retry";
  const ready = timerDone && started && (links.length === 0 || (allClicked && retrying));

  // Har waqt saaf instruction — user ko pata rahe next kya karna hai
  const guide = links.length === 0
    ? {
        tone: "border-white/10 bg-white/[0.03] text-muted-foreground",
        text: "No sponsor link in this stage — press the unlock button below to continue.",
      }
    : !started
    ? {
        tone: "border-white/10 bg-white/[0.03] text-muted-foreground",
        text: "Step 1 — tap the sponsor link above. It opens in a new tab; stay there a few seconds, then come back here.",
      }
    : remaining > 0
      ? {
          tone: "border-primary/30 bg-primary/10 text-primary",
          text: `Step 2 — keep the sponsor page open. ${remaining}s left on the timer; press the button after it finishes.`,
        }
      : retrying
        ? {
            tone: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
            text: "Visit confirmed. Verification is finishing — the unlock completes by itself in a few seconds.",
          }
        : {
            tone: "border-white/10 bg-white/[0.03] text-muted-foreground",
            text: "Step 3 — press the unlock button below to finish this stage.",
          };

  return (
    <div className="neon-panel p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Stage {step} of 2</span>
          <h2 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium tabular-nums ${
            failed
              ? "border-amber-400/30 bg-amber-400/10 text-amber-300"
              : retrying && timerDone
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                : "border-white/10 bg-white/[0.04] text-muted-foreground"
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          {!started
            ? `${seconds}s timer`
            : remaining > 0
              ? fmt(remaining)
              : retrying
                ? "Verifying"
                : failed
                  ? "2nd visit needed"
                  : "Timer completed"}
        </span>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            failed ? "bg-amber-400" : timerDone ? "bg-emerald-400" : "bg-gradient-to-r from-primary to-accent"
          }`}
          style={{
            width: `${started ? Math.min(100, Math.round(((seconds - remaining) / Math.max(seconds, 1)) * 100)) : 0}%`,
          }}
        />
      </div>

      {links.length > 0 ? (
        <div className="mt-4 space-y-2">
          {links.map((ad, i) => {
            const clicked = clicks.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => onOpen(i, ad.url)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  retrying
                    ? "border-emerald-400/40 bg-emerald-400/10"
                    : failed
                      ? "border-amber-400/40 bg-amber-400/10 hover:border-amber-400/70"
                      : "border-white/10 bg-white/[0.03] hover:border-primary/40 hover:bg-primary/[0.06]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <MousePointerClick
                    className={`h-4 w-4 shrink-0 ${retrying ? "text-emerald-300" : failed ? "text-amber-300" : "text-primary"}`}
                  />
                  <span className="truncate text-sm text-foreground/90">{ad.label}</span>
                </span>
                {retrying && clicked ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Opened
                  </span>
                ) : failed ? (
                  <span className="shrink-0 text-xs font-semibold text-amber-300">Open again</span>
                ) : clicked ? (
                  <span className="shrink-0 text-xs text-muted-foreground">Visit 1 done</span>
                ) : (
                  <span className="shrink-0 text-xs text-muted-foreground">Open link</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No sponsor link in this stage — only the timer runs.</p>
      )}

      {links.length > 0 && (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Every stage has <b className="text-foreground/90">two sponsor visits</b>: the first opens the ad, the second confirms it. Stay a
          few seconds on the sponsor page each time, then come back here.
        </p>
      )}

      {failed ? (
        <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4">
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-200">
            <Clock className="h-4 w-4" /> Visit 1 done — one more to confirm
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-200/80">
            Open the <b>same sponsor link once more</b>. That second visit confirms this stage, and the
            button below unlocks.
          </p>
        </div>
      ) : (
        <AdVerifyPanel seconds={seconds} remaining={remaining} started={started} />
      )}

      {children}

      <button
        type="button"
        onClick={onComplete}
        disabled={completing || waiting}
        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-all ${
          completing || waiting
            ? "cursor-not-allowed bg-white/[0.05] text-muted-foreground"
            : ready
              ? "bg-gradient-to-r from-primary to-accent text-primary-foreground hover:scale-[1.01] neon-glow"
              : "border border-white/15 bg-white/[0.06] text-foreground/90 hover:border-primary/40"
        }`}
      >
        {completing || waiting ? (
          <><Loader2 className="h-4 w-4 animate-spin" /> Verifying…</>
        ) : step === 1 ? (
          <><ArrowRight className="h-4 w-4" /> Unlock now — Stage 2</>
        ) : (
          <><Lock className="h-4 w-4" /> Unlock now</>
        )}
      </button>

      {!failed && (
        <div className={`mt-3 rounded-xl border px-4 py-3 text-[11px] leading-relaxed ${guide.tone}`}>
          {guide.text}
        </div>
      )}

      {waiting && (
        <p className="mt-2 text-center text-[11px] text-muted-foreground">Verifying — this takes a few seconds. Keep this page open.</p>
      )}

      {error && <p className="mt-2.5 text-center text-xs text-rose-300">{error}</p>}
    </div>
  );
}