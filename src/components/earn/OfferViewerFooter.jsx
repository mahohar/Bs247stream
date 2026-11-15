import { Check, Loader2, MousePointerClick } from "lucide-react";

export default function OfferViewerFooter({ active, clicks, confirming, error, onOpen }) {
  return (
    <div className="shrink-0 border-t border-border px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <p className="text-xs leading-relaxed text-muted-foreground">If the sponsor page stays blank, use Open browser. Keep it open for the required visit time, then return here.</p>
      {error && <p role="alert" className="mt-1 text-xs text-destructive">Your click was not saved. Tap again to record it without reloading the page.</p>}
      <button type="button" onClick={onOpen} disabled={confirming || (active && clicks > 0)} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-70">
        {confirming ? <Loader2 className="h-4 w-4 animate-spin" /> : clicks > 0 ? <Check className="h-4 w-4" /> : <MousePointerClick className="h-4 w-4" />}
        {confirming ? "Recording click…" : clicks > 0 && active ? "Click recorded" : active ? "Record click again" : "Open offer"}
      </button>
    </div>
  );
}