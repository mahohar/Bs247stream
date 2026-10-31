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

  return (
    <div className="rounded-2xl border border-stone-300 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-[0.18em] text-stone-500">Stage {step} of 2</span>
          <h2 className="mt-1 text-lg sm:text-xl font-semibold tracking-tight text-stone-900">{title}</h2>
        </div>
        <span
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
            failed
              ? "bg-amber-50 text-amber-700"
              : retrying && timerDone
                ? "bg-emerald-50 text-emerald-700"
                : "bg-stone-100 text-stone-600"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          {failed ? "Visit 2 pending" : started ? (timerDone ? "Time completed" : fmt(remaining)) : `${seconds}s`}
        </span>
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
                    ? "border-emerald-300 bg-emerald-50/60"
                    : failed
                      ? "border-amber-300 bg-amber-50/60 hover:border-amber-500"
                      : "border-stone-300 bg-white hover:border-stone-900 hover:bg-stone-50"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <MousePointerClick
                    className={`w-4 h-4 shrink-0 ${retrying ? "text-emerald-600" : failed ? "text-amber-600" : "text-stone-900"}`}
                  />
                  <span className="truncate text-sm text-stone-800">{ad.label}</span>
                </span>
                {retrying && clicked ? (
                  <span className="shrink-0 inline-flex items-center gap-1 text-xs text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" /> Opened
                  </span>
                ) : failed ? (
                  <span className="shrink-0 text-xs font-semibold text-amber-700">Open again</span>
                ) : clicked ? (
                  <span className="shrink-0 text-xs text-stone-500">Visit 1 done</span>
                ) : (
                  <span className="shrink-0 text-xs text-stone-500">Open link</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-4 text-sm text-stone-500">No sponsor link in this stage — only the timer runs.</p>
      )}

      {links.length > 0 && (
        <p className="mt-3 text-xs leading-relaxed text-stone-600">
          Every stage has <b>two sponsor visits</b>: the first opens the ad, the second confirms it. Stay a
          few seconds on the sponsor page each time, then come back here.
        </p>
      )}

      {failed ? (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800">
            <Clock className="w-4 h-4" /> Visit 1 done — one more to confirm
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-800/90">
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
        disabled={!ready || completing || waiting}
        className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-colors ${
          ready && !completing && !waiting
            ? "bg-stone-900 text-stone-50 hover:bg-stone-800"
            : "bg-stone-200 text-stone-500 cursor-not-allowed"
        }`}
      >
        {completing || waiting ? (
          <><Loader2 className="w-4 h-4 animate-spin" /> Verifying…</>
        ) : step === 1 ? (
          <><ArrowRight className="w-4 h-4" /> Unlock now — Stage 2</>
        ) : (
          <><Lock className="w-4 h-4" /> Unlock now</>
        )}
      </button>

      {!failed && !retrying && links.length > 0 && (
        <p className="mt-2 text-center text-[11px] text-stone-500">The button activates after the second sponsor visit of this stage.</p>
      )}

      {waiting && (
        <p className="mt-2 text-center text-[11px] text-stone-500">Verifying — this takes a few seconds. Keep this page open.</p>
      )}

      {error && <p className="mt-2.5 text-center text-xs text-rose-700">{error}</p>}
    </div>
  );
}