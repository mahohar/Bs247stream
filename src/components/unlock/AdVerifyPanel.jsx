import { Clock, CheckCircle2 } from "lucide-react";

// Front-facing timer on screen — the background verify time is never shown
export default function AdVerifyPanel({ seconds, remaining, started }) {
  if (!started) return null;

  const total = Math.max(1, Number(seconds) || 0);
  const left = Math.max(0, Number(remaining) || 0);
  const pct = Math.min(100, Math.round(((total - left) / total) * 100));
  const done = left <= 0;

  return (
    <div className="mt-4 rounded-xl border border-stone-300 bg-stone-50 p-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-stone-500">
          <Clock className="w-3.5 h-3.5" /> Timer
        </span>
        <span className={`text-sm font-semibold tabular-nums ${done ? "text-emerald-700" : "text-stone-900"}`}>
          {done ? "Completed" : `${left}s`}
        </span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${done ? "bg-emerald-500" : "bg-stone-900"}`}
          style={{ width: `${done ? 100 : pct}%` }}
        />
      </div>

      {done ? (
        <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" /> Time completed — you can unlock now
        </p>
      ) : (
        <p className="mt-2.5 text-xs text-stone-600">
          Keep the ad page open and click the ad — the timer is running on its own.
        </p>
      )}
    </div>
  );
}