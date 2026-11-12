import { useEffect, useState } from "react";
import { Coins, ArrowUpRight, Loader2, ShieldCheck, Check, Lock, RotateCw } from "lucide-react";
import OfferStartDialog from "@/components/earn/OfferStartDialog";
import OfferTimeWarning from "@/components/earn/OfferTimeWarning";
import OfferViewer from "@/components/earn/OfferViewer";

const minutesLeft = (seconds) => Math.max(1, Math.ceil(seconds / 60));

export default function OfferCard({ offer, busy, onStart, onClaim, onConfirmClick }) {
  const [attemptId, setAttemptId] = useState(null);
  const [clicks, setClicks] = useState(0);
  const [claiming, setClaiming] = useState(false);
  const [done, setDone] = useState(false);
  const [locked, setLocked] = useState(Math.max(0, offer.cooldown_left || 0));
  const [verifyLeft, setVerifyLeft] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewerUrl, setViewerUrl] = useState("");
  // Attempt ka link yaad rakhte hain — beech me band ho jaye to usi process par wapas ja sakte hain
  const [attemptUrl, setAttemptUrl] = useState("");

  useEffect(() => {
    setLocked(Math.max(0, offer.cooldown_left || 0));
  }, [offer.cooldown_left]);

  useEffect(() => {
    if (locked <= 0) return;
    const t = setTimeout(() => setLocked((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [locked]);

  // Background verify: admin ke set kiye seconds pure hone tak claim nahi khulta,
  // aur user ko bacha hua time dikhaya bhi nahi jata.
  useEffect(() => {
    if (verifyLeft <= 0) return;
    const t = setTimeout(() => setVerifyLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [verifyLeft]);

  // Har click server par record hota hai — bina click claim nahi hota.
  const confirmClick = async () => {
    setClicks((c) => c + 1);
    if (attemptId) await onConfirmClick?.(offer, attemptId);
  };

  const open = async () => {
    setDone(false);
    setClicks(0);
    const res = await onStart(offer, { inApp: true });
    if (res?.attempt_id) {
      setAttemptId(res.attempt_id);
      setVerifyLeft(Math.max(5, Number(res.seconds) || Number(offer.seconds) || 30));
      setDialogOpen(false);
      if (res.url) {
        setAttemptUrl(res.url);
        setViewerUrl(res.url);
      }
    }
    return res;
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

      {attemptId && !isLocked && verifyLeft > 0 && (
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Offer opened. Click the ad inside that tab, keep it open, then claim here.
        </p>
      )}

      {attemptId && !isLocked && verifyLeft > 0 && verifyLeft <= 30 && (
        <OfferTimeWarning url={offer.url} secondsLeft={verifyLeft} />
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
          onClick={() => attemptUrl && setViewerUrl(attemptUrl)}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs font-semibold text-primary transition-opacity hover:opacity-90"
        >
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Verify chal raha hai — offer dobara kholen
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
            onClick={() => attemptUrl && setViewerUrl(attemptUrl)}
            className="mt-2 inline-flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <RotateCw className="h-3 w-3" /> Offer phir se kholen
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

      <OfferViewer
        open={!!viewerUrl}
        url={viewerUrl}
        title={offer.title}
        seconds={verifyLeft}
        clicks={clicks}
        onClickConfirmed={confirmClick}
        onClose={() => setViewerUrl("")}
      />
    </div>
  );
}