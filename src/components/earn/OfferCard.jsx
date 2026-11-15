import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Coins, Loader2, Lock, RotateCw, ShieldCheck } from "lucide-react";
import OfferStartDialog from "@/components/earn/OfferStartDialog";
import OfferBrowser from "@/components/earn/OfferBrowser";
import useOfferCountdown from "@/components/earn/useOfferCountdown";

const minutesLeft = (seconds) => Math.max(1, Math.ceil(seconds / 60));

export default function OfferCard({ offer, busy, onStart, onClaim }) {
  const [attemptId, setAttemptId] = useState(null);
  const [url, setUrl] = useState("");
  const [total, setTotal] = useState(Number(offer.seconds) || 30);
  const [claiming, setClaiming] = useState(false);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");
  const [browserOpen, setBrowserOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [locked, setLocked] = useOfferCountdown(offer.cooldown_left);
  const [verifyLeft, setVerifyLeft] = useOfferCountdown();

  useEffect(() => {
    setLocked(Math.max(0, offer.cooldown_left || 0));
  }, [offer.cooldown_left]);

  const open = async () => {
    setDone(false);
    setNote("");
    const res = await onStart(offer);
    if (res?.attempt_id) {
      setAttemptId(res.attempt_id);
      setUrl(res.url || "");
      setTotal(Number(res.seconds) || Number(offer.seconds) || 30);
      setVerifyLeft(Math.max(0, Number(res.remaining) || 0));
      setDialogOpen(false);
      setBrowserOpen(true);
    }
    return res;
  };

  const resume = () => {
    if (!url) return;
    setNote("");
    setBrowserOpen(true);
  };

  const openTab = () => {
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };

  const claim = async () => {
    if (!attemptId || claiming) return;
    setClaiming(true);
    const d = await onClaim(offer, attemptId);
    setClaiming(false);
    if (d?.ok) {
      setBrowserOpen(false);
      setAttemptId(null);
      setDone(true);
      setNote("");
      setLocked(Number(d.cooldown_seconds) || 0);
    } else if (d?.error === "too_early") {
      setVerifyLeft(Number(d.wait) || 0);
      setNote("The server needs a little more time on the offer page.");
    } else if (d?.error === "cooldown") {
      setBrowserOpen(false);
      setAttemptId(null);
      setLocked(Number(d.wait) || 0);
    } else if (d?.error === "expired") {
      setBrowserOpen(false);
      setAttemptId(null);
      setNote("This visit expired. Open the offer again to earn.");
    } else {
      setNote("Could not verify this visit. Please try claiming again.");
    }
  };

  const isLocked = locked > 0;

  return (
    <div className="neon-card flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold tracking-tight">{offer.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {offer.note || "Open the offer, stay for the timer, then claim your credit."}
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

      {attemptId && !isLocked && (
        <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {verifyLeft > 0 ? (
            <>
              Offer opened inside Bs247 — keep it open for{" "}
              <span className="font-semibold text-foreground">{verifyLeft}s</span>.
            </>
          ) : (
            <>Visit time complete. Claim your credit below.</>
          )}
        </p>
      )}

      {note && (
        <p role="status" className="mt-2 text-[11px] leading-relaxed text-amber-300">
          {note}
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
      ) : attemptId && verifyLeft > 0 ? (
        <button
          type="button"
          onClick={resume}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs font-semibold text-primary transition-opacity hover:opacity-90"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Continue offer — {verifyLeft}s left
        </button>
      ) : attemptId ? (
        <>
          <button
            type="button"
            onClick={claim}
            disabled={claiming}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {claiming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Coins className="h-3.5 w-3.5" />}
            Claim {offer.credits} credit
          </button>
          <button
            type="button"
            onClick={resume}
            className="mt-2 inline-flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <RotateCw className="h-3 w-3" /> Visit offer page again
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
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

      <OfferStartDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        offer={offer}
        busy={busy}
        onOpenLink={open}
      />

      <OfferBrowser
        open={browserOpen}
        title={offer.title}
        url={url}
        totalSeconds={total}
        secondsLeft={verifyLeft}
        credits={offer.credits}
        busy={claiming}
        note={note}
        onClaim={claim}
        onClose={() => setBrowserOpen(false)}
        onOpenTab={openTab}
      />
    </div>
  );
}