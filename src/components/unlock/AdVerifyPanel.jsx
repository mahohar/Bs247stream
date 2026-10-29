import { Clock, AlertTriangle, ShieldCheck } from "lucide-react";

// Screen par dikhne wala front timer
const FRONT_SECONDS = 15;

export default function AdVerifyPanel({ seconds, remaining, started }) {
  if (!started) return null;

  const total = Math.max(Number(seconds) || 0, Number(remaining) || 0);
  const elapsed = Math.max(0, total - remaining);
  const frontTotal = Math.min(FRONT_SECONDS, total);
  const frontLeft = Math.max(0, frontTotal - elapsed);
  const frontPct = frontTotal ? Math.min(100, Math.round((elapsed / frontTotal) * 100)) : 100;
  const verified = remaining <= 0;

  return (
    <div className="mt-4 rounded-xl border border-stone-300 bg-stone-50 p-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-stone-500">
          <Clock className="w-3.5 h-3.5" /> Background verify
        </span>
        <span className="text-sm font-semibold tabular-nums text-stone-900">{remaining}s</span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${verified ? "bg-emerald-500" : "bg-stone-900"}`}
          style={{ width: `${verified ? 100 : frontPct}%` }}
        />
      </div>

      {verified ? (
        <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5" /> Verify ho gaya — ab unlock kar sakte ho
        </p>
      ) : frontLeft > 0 ? (
        <p className="mt-2.5 text-xs text-stone-600">
          Front check <b className="tabular-nums">{frontLeft}s</b> — ad page kholo aur ad par click karo.
        </p>
      ) : (
        <div className="mt-2.5 space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <AlertTriangle className="w-3.5 h-3.5" /> Verify nahi hua — complete karo
          </p>
          <p className="text-xs leading-relaxed text-stone-600">
            Ad page par click karo. Unlock <b className="tabular-nums">{remaining}s</b> baad hoga.
          </p>
        </div>
      )}
    </div>
  );
}