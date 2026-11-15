import { AlertTriangle, ExternalLink, Loader2, MousePointerClick, ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

const STEPS = [
  "Press the button below — the offer page opens in a new tab and the 60 second timer starts.",
  "Complete every step or stage written on the offer page.",
  "Come back to the app — a second 60 second check runs in the background.",
  "When verification finishes, tap Claim credit. Each offer locks for 60 minutes after that.",
];

export default function OfferStartDialog({ open, onOpenChange, offer, busy, error, onOpenLink }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1.25rem)] max-w-md gap-3 overflow-y-auto rounded-2xl p-4 sm:w-full sm:gap-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Read before opening
          </DialogTitle>
          <DialogDescription className="line-clamp-2 break-words pr-6 text-xs">
            {offer.title}
          </DialogDescription>
        </DialogHeader>

        <ol className="space-y-2 text-[12px] leading-relaxed text-foreground/85 sm:space-y-2.5 sm:text-[13px]">
          {STEPS.map((step, i) => (
            <li key={i} className="flex gap-2 sm:gap-2.5">
              <span className="mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary/15 text-[10px] font-bold text-primary">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 sm:p-3.5">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
            <MousePointerClick className="h-3 w-3" /> Important
          </p>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-amber-200 sm:text-xs">
            The visit time is checked on our server. Closing the page early or claiming too fast means no credit.
            This timer confirms visit time only, not an ad click. One credit per offer, then that offer stays
            locked for a while.
          </p>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2.5 text-[11.5px] leading-relaxed text-rose-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={onOpenLink}
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 sm:py-3.5"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
          {busy ? "Opening offer…" : "Open offer link"}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground">
          <ShieldCheck className="h-3 w-3" /> Server verified visit
        </p>
      </DialogContent>
    </Dialog>
  );
}