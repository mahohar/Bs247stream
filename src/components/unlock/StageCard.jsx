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
  onOpen,
  onComplete,
  completing,
  waiting,
  error,
  children,
}) {
  const allClicked = links.length === 0 || links.every((_, i) => clicks.includes(i));
  const timerDone = remaining <= 0;
  const ready = allClicked && timerDone && (links.length === 0 || started);

  return (
    <div className="rounded-2xl border border-stone-300 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-stone-500">Stage {step} of 2</span>
          <h2 className="mt-1 text-lg sm:text-xl font-semibold tracking-tight text-stone-900">{title}</h2>
        </div>
        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
            timerDone && started ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          {started ? (timerDone ? "Time completed" : fmt(remaining)) : `${seconds}s`}
        </span>
      </div>

      {links.length > 0 ? (
        <div className="mt-4 space-y-2">
          {links.map((ad, i) => {
            const done = clicks.includes(i);
            return (
              <button
                key={i}
                type="button"
                onClick={() => onOpen(i, ad.url)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                  done
                    ? "border-emerald-300 bg-emerald-50/60"
                    : "border-stone-300 bg-white hover:border-stone-900 hover:bg-stone-50"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <MousePointerClick className={`w-4 h-4 shrink-0 ${done ? "text-emerald-600" : "text-stone-900"}`} />
                  <span className="truncate text-sm text-stone-800">{ad.label}</span>
                </span>
                {done ? (
                  <span className="shrink-0 inline-flex items-center gap-1 text-xs text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" /> Opened
                  </span>
                ) : (
                  <span className="shrink-0 text-xs text-stone-500">Open ad</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-stone-500">Is stage me koi sponsor link nahi — sirf timer chalega.</p>
      )}

      {links.length > 0 && !started && (
        <div className="mt-3 space-y-1">
          <p className="text-xs text-stone-500">Timer pehla ad kholne par shuru hoga.</p>
          <p className="text-xs text-stone-600">
            Link kholne ke baad <b>20 second</b> ad page par ruko aur ad par click karo — tabhi verify hota hai.
          </p>
        </div>
      )}

      <AdVerifyPanel seconds={seconds} remaining={remaining} started={started} />

      {children}

      <button
        type="button"
        onClick={onComplete}
        disabled={!ready || completing || waiting}
        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-colors ${
          ready && !completing && !waiting
            ? "bg-stone-900 text-stone-50 hover:bg-stone-800"
            : "bg-stone-200 text-stone-500 cursor-not-allowed"
        }`}
      >
        {completing || waiting ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Verify ho raha hai…</>
        ) : step === 1 ? (
          <><ArrowRight className="w-4 h-4" /> Unlock now — Stage 2</>
        ) : (
          <><Lock className="w-4 h-4" /> Unlock now</>
        )}
      </button>

      {error && <p className="mt-2.5 text-center text-xs text-rose-700">{error}</p>}
    </div>
  );
}