import { useEffect, useState } from "react";
import { AlertTriangle, ArrowUpRight, Check, Coins, Loader2, Lock, ShieldCheck } from "lucide-react";
import OfferStartDialog from "@/components/earn/OfferStartDialog";
import OfferBrowser from "@/components/earn/OfferBrowser";
import useOfferCountdown from "@/components/earn/useOfferCountdown";

const minutesLeft = (seconds) => Math.max(1, Math.ceil(seconds / 60));

// Offer open hone se pehle aane wali server errors — dialog ke andar hi dikhni chahiye.
function startErrorText(res) {
  if (!res) return "Could not open the offer. Please try again.";
  if (res.error === "cooldown") {
    return `This offer is already claimed. Try another offer, or come back in ${Math.ceil((res.wait || 0) / 60)}m.`;
  }
  if (res.error === "rate_limited") return "Too many offer starts today. Please try again tomorrow.";
  if (res.error === "network") return "Could not reach the server. Check your connection and try again.";
  return "This offer is not available right now. Please pick another one.";
}

// Sponsor link hamesha naye tab me khulta hai.
// window.open "noopener" ke saath null return karta hai (browser usko blocked samajhta hai)
// aur purana fallback poori site ko sponsor link par le jata tha — isliye anchor click use hota hai.
function openTab(url) {
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export default function OfferCard({ offer, busy, onStart, onClaim, onRecordClick }) {
  const [attemptId, setAttemptId] = useState(null);
  const [url, setUrl] = useState("");
  const [clicked, setClicked] = useState(false);
  const [stageSeconds, setStageSeconds] = useState(Number(offer.stage_seconds) || 60);
  const [totalSeconds, setTotalSeconds] = useState(Number(offer.seconds) || 120);
  const [left, restart] = useOfferCountdown();
  const [locked, lockFor] = useOfferCountdown();
  const [claiming, setClaiming] = useState(false);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");
  const [browserOpen, setBrowserOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [openError, setOpenError] = useState("");

  useEffect(() => {
    lockFor(Math.max(0, offer.cooldown_left || 0));
  }, [offer.cooldown_left]);

  // stage1 = pehle 60s (countdown dikhta hai), stage2 = agle 60s (sirf warning)
  const phase = !clicked ? "idle" : left > stageSeconds ? "stage1" : left > 0 ? "stage2" : "ready";
  const stage1Left = Math.max(0, left - stageSeconds);

  const open = async () => {
    setDone(false);
    setNote("");
    setOpenError("");
    const res = await onStart(offer);
    if (res?.attempt_id) {
      setAttemptId(res.attempt_id);
      setUrl(res.url || "");
      setStageSeconds(Number(res.stage_seconds) || 60);
      setTotalSeconds(Number(res.total_seconds) || Number(res.seconds) || 120);
      setClicked(!!res.clicked);
      restart(res.clicked ? Math.max(0, Number(res.remaining) || 0) : 0);
      setDialogOpen(false);
      setBrowserOpen(true);
    } else {
      setOpenError(startErrorText(res));
    }
    return res;
  };

  const openLink = async () => {
    if (!url) return;
    openTab(url);
    if (!attemptId) return;
    setNote("");
    const res = await onRecordClick?.(offer, attemptId);
    const rem = Number(res?.remaining);
    if (res?.ok) {
      setClicked(true);
      restart(Number.isFinite(rem) ? Math.max(0, rem) : totalSeconds);
    }
  };

  const claim = async () => {
    if (!attemptId || claiming) return;
    setClaiming(true);
    const d = await onClaim(offer, attemptId);
    setClaiming(false);
    if (d?.ok) {
      setBrowserOpen(false);
      setAttemptId(null);
      setClicked(false);
      restart(0);
      setDone(true);
      setNote("");
      lockFor(Number(d.cooldown_seconds) || 0);
    } else if (d?.error === "too_early") {
      restart(Math.max(0, Number(d.wait) || 0));
      setNote("The server needs a little more time on the offer page.");
    } else if (d?.error === "cooldown") {
      setBrowserOpen(false);
      setAttemptId(null);
      setClicked(false);
      restart(0);
      lockFor(Number(d.wait) || 0);
    } else if (d?.error === "expired") {
      setBrowserOpen(false);
      setAttemptId(null);
      setClicked(false);
      restart(0);
      setNote("This visit expired. Open the offer again to earn.");
    } else {
      setNote("Could not verify this visit. Please try claiming again.");
    }
  };

  const resume = () => {
    if (!url) return;
    setNote("");
    setBrowserOpen(true);
  };

  const isLocked = locked > 0;

  return (
    <div className="neon-card flex h-full flex-col p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold tracking-tight sm:text-[15px]">{offer.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {offer.note || "Open the offer, finish the steps on that page, then claim your credit."}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
          <Coins className="h-3 w-3" /> {offer.credits}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <span className="rounded-full bg-white/[0.05] px-2 py-0.5">60s + 60s check</span>
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" /> Server verified
        </span>
      </div>

      {attemptId && (
        <div
          className={`mt-3 rounded-xl border px-3 py-2 text-[11px] leading-relaxed ${
            phase === "stage2"
              ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
              : phase === "ready"
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                : "border-white/10 bg-white/[0.03] text-muted-foreground"
          }`}
        >
          {phase === "idle" && <>Tap the offer link below to start the 60 second timer.</>}
          {phase === "stage1" && (
            <>
              Step 1 running — keep the offer page open for{" "}
              <span className="font-semibold text-foreground">{stage1Left}s</span>.
            </>
          )}
          {phase === "stage2" && (
            <span className="inline-flex gap-1.5">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
              <span>
                Your offer task is not verified. Complete the process on the offer page and tap the link
                again — this check runs in the background.
              </span>
            </span>
          )}
          {phase === "ready" && <>Visit verified. Claim your credit below.</>}
        </div>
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
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-muted-foreground sm:py-3"
        >
          <Lock className="h-3.5 w-3.5" /> Claimed — available again in {minutesLeft(locked)}m
        </button>
      ) : !attemptId ? (
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          disabled={busy}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-foreground/90 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50 sm:py-3"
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
      ) : phase === "ready" ? (
        <>
          <button
            type="button"
            onClick={claim}
            disabled={claiming}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 sm:py-3"
          >
            {claiming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Coins className="h-3.5 w-3.5" />}
            Claim {offer.credits} credit
          </button>
          <button
            type="button"
            onClick={openLink}
            className="mt-2 inline-flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowUpRight className="h-3 w-3" /> Visit offer page again
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={resume}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs font-semibold text-primary transition-opacity hover:opacity-90 sm:py-3"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {phase === "stage1" ? `Continue — ${stage1Left}s left` : "Verifying your task…"}
          </button>
          <button
            type="button"
            onClick={openLink}
            className="mt-2 inline-flex w-full items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowUpRight className="h-3 w-3" /> Open offer link
          </button>
        </>
      )}

      <OfferStartDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        offer={offer}
        busy={busy}
        error={openError}
        onOpenLink={open}
      />

      <OfferBrowser
        open={browserOpen}
        title={offer.title}
        url={url}
        phase={phase}
        stageSeconds={stageSeconds}
        secondsLeft={stage1Left}
        credits={offer.credits}
        busy={claiming}
        note={note}
        onOpenLink={openLink}
        onClaim={claim}
        onClose={() => setBrowserOpen(false)}
      />
    </div>
  );
}