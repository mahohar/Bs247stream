import { useEffect, useState } from "react";
import { Coins, ArrowUpRight, Loader2, ShieldCheck, Check } from "lucide-react";

export default function OfferCard({ offer, busy, onStart, onClaim }) {
  const [attempt, setAttempt] = useState(null); // { id, left }
  const [claiming, setClaiming] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!attempt || attempt.left <= 0) return;
    const t = setTimeout(() => setAttempt((a) => (a ? { ...a, left: a.left - 1 } : a)), 1000);
    return () => clearTimeout(t);
  }, [attempt]);

  const open = async () => {
    setDone(false);
    const res = await onStart(offer);
    if (res?.attempt_id) setAttempt({ id: res.attempt_id, left: res.seconds || offer.seconds });
  };

  const claim = async () => {
    if (!attempt) return;
    setClaiming(true);
    const ok = await onClaim(offer, attempt.id);
    setClaiming(false);
    if (ok) {
      setAttempt(null);
      setDone(true);
    }
  };

  const ready = attempt && attempt.left <= 0;

  return (
    <div className="neon-card flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold tracking-tight">{offer.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {offer.note || "Open the link, stay a few seconds, then claim your credit."}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
          <Coins className="h-3 w-3" /> {offer.credits}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="rounded-full bg-white/[0.05] px-2 py-0.5">{offer.seconds}s check</span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" /> Server verified
        </span>
      </div>

      {!attempt && (
        <button
          type="button"
          onClick={open}
          disabled={busy}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-foreground/90 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : done ? <Check className="h-3.5 w-3.5 text-primary" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
          {done ? "Credit added — open again" : "Open link"}
        </button>
      )}

      {attempt && (
        <button
          type="button"
          onClick={claim}
          disabled={!ready || claiming}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:bg-secondary disabled:text-muted-foreground"
        >
          {claiming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Coins className="h-3.5 w-3.5" />}
          {ready ? `Claim ${offer.credits} credit` : `Verifying… ${attempt.left}s`}
        </button>
      )}
    </div>
  );
}