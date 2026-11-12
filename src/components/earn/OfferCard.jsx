import { useEffect, useState } from "react";
import { Coins, ArrowUpRight, Loader2, ShieldCheck, Check, Lock } from "lucide-react";
import OfferInstructions from "@/components/earn/OfferInstructions";

const minutesLeft = (seconds) => Math.max(1, Math.ceil(seconds / 60));

export default function OfferCard({ offer, busy, onStart, onClaim }) {
  const [attemptId, setAttemptId] = useState(null);
  const [claiming, setClaiming] = useState(false);
  const [done, setDone] = useState(false);
  const [locked, setLocked] = useState(Math.max(0, offer.cooldown_left || 0));

  useEffect(() => {
    setLocked(Math.max(0, offer.cooldown_left || 0));
  }, [offer.cooldown_left]);

  useEffect(() => {
    if (locked <= 0) return;
    const t = setTimeout(() => setLocked((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [locked]);

  const open = async () => {
    setDone(false);
    const res = await onStart(offer);
    if (res?.attempt_id) setAttemptId(res.attempt_id);
  };

  const claim = async () => {
    if (!attemptId) return;
    setClaiming(true);
    const d = await onClaim(offer, attemptId);
    setClaiming(false);
    if (d?.ok) {
      setAttemptId(null);
      setDone(true);
      setLocked(Number(d.cooldown_seconds) || 0);
    } else if (d?.error === "cooldown") {
      setAttemptId(null);
      setLocked(Number(d.wait) || 0);
    }
  };

  const isLocked = locked > 0;

  return (
    <div className="neon-card flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold tracking-tight">{offer.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {offer.note || "Open the sponsor page, stay there, then claim your credit."}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
          <Coins className="h-3 w-3" /> {offer.credits}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="rounded-full bg-white/[0.05] px-2 py-0.5">{offer.seconds}s on page</span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" /> Server verified
        </span>
      </div>

      <OfferInstructions seconds={offer.seconds} className="mt-3" />

      {attemptId && !isLocked && (
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Offer opened. Stay on it for {offer.seconds}s and tap inside that page, then claim here.
        </p>
      )}

      {isLocked ? (
        <button
          type="button"
          disabled
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-muted-foreground"
        >
          <Lock className="h-3.5 w-3.5" /> Claimed — available again in {minutesLeft(locked)}m
        </button>
      ) : attemptId ? (
        <button
          type="button"
          onClick={claim}
          disabled={claiming}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {claiming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Coins className="h-3.5 w-3.5" />}
          Claim {offer.credits} credit
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={busy}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-foreground/90 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : done ? (
            <Check className="h-3.5 w-3.5 text-primary" />
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5" />
          )}
          {done ? "Credit added — pick another offer" : "Open offer"}
        </button>
      )}
    </div>
  );
}