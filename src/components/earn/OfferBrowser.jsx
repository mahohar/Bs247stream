import { ArrowUpRight, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import OfferVisitStatus from "@/components/earn/OfferVisitStatus";

export default function OfferBrowser({ open, title, url, phase = "idle", secondsLeft = 0, credits = 1, busy, starting, error, note, onOpenLink, onRetry, onClaim, onClose }) {
  return (
    <Dialog open={open} onOpenChange={(value) => { if (!value) onClose(); }}>
      <DialogContent className="flex max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg flex-col gap-0 overflow-hidden rounded-2xl p-0">
        <DialogHeader className="shrink-0 border-b border-border p-4 pr-10 text-left">
          <DialogTitle className="break-words text-base leading-snug">{title}</DialogTitle>
          <DialogDescription className="text-xs">Sponsor visit · 60 seconds + 60 seconds · hourly cooldown</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 space-y-4 overflow-y-auto p-4">
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Open the sponsor link below. It opens in a separate tab.</li>
            <li>Follow the sponsor page instructions, then return to this app.</li>
            <li>Wait for both 60-second steps, then claim your credit.</li>
          </ol>
          <p className="rounded-xl bg-secondary p-3 text-xs leading-relaxed text-muted-foreground">The server checks elapsed time only. It cannot inspect the sponsor page, prove how long it stayed open, or confirm an installation or form submission.</p>
          {starting ? <p role="status" className="flex items-center justify-center gap-2 py-3 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Preparing your offer…</p>
            : url ? <a href={url} target="_blank" rel="noopener noreferrer" onClick={onOpenLink}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary">
                <ArrowUpRight className="h-4 w-4" /> {phase === "idle" ? "Open sponsor in new tab" : "Visit sponsor again"}
              </a> : null}
          {error && <div role="alert" className="space-y-2 text-xs text-destructive"><p>{error}</p><button type="button" onClick={onRetry} disabled={starting} className="min-h-10 rounded-lg border border-border px-3 font-semibold text-foreground">Try again</button></div>}
          <p className="text-xs leading-relaxed text-muted-foreground">If your in-app browser blocks new tabs, open this app in Chrome or Safari. The sponsor link never replaces this app through an automatic fallback.</p>
        </div>
        <OfferVisitStatus phase={phase} secondsLeft={secondsLeft} credits={credits} busy={busy} note={note} onClaim={onClaim} />
      </DialogContent>
    </Dialog>
  );
}