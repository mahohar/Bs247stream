import { Coins, Loader2, ShieldCheck, Timer } from "lucide-react";

export default function OfferVisitStatus({ phase, secondsLeft, credits, busy, note, onClaim }) {
  const ready = phase === "ready";
  return (
    <div className="shrink-0 space-y-3 border-t border-border bg-card p-4">
      {phase !== "idle" && (
        <div role="status" className="rounded-xl bg-secondary p-3 text-center">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <Timer className="h-4 w-4" />
            {phase === "stage1" ? `${secondsLeft}s remaining in step 1` : phase === "stage2" ? "Step 2: waiting period in progress" : "Waiting period complete"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {phase === "stage2" ? "The second 60 seconds run in the background. No extra click is required." : ready ? "Claim to let the server confirm your elapsed time." : "Your timer continues when you switch tabs."}
          </p>
        </div>
      )}
      {note && <p role="alert" className="text-xs leading-relaxed text-destructive">{note}</p>}
      <button type="button" onClick={onClaim} disabled={!ready || busy}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />}
        {busy ? "Confirming with server…" : ready ? `Claim ${credits} credit${credits === 1 ? "" : "s"}` : phase === "idle" ? "Open the sponsor link first" : "Wait for both steps to finish"}
      </button>
      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
        <ShieldCheck className="h-3 w-3 shrink-0" /> Elapsed-time check only, not proof of sponsor task completion.
      </p>
    </div>
  );
}