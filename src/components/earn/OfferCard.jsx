import { Coins, ArrowUpRight, Loader2 } from "lucide-react";

export default function OfferCard({ offer, busy, onStart }) {
  return (
    <div className="neon-card flex flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold tracking-tight">{offer.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {offer.note || `Complete the offer and come back — credits land automatically.`}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
          <Coins className="h-3 w-3" /> {offer.credits}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="rounded-full bg-white/[0.05] px-2 py-0.5">~{offer.seconds}s</span>
        <span>Auto-confirmed</span>
      </div>

      <button
        type="button"
        onClick={() => onStart(offer)}
        disabled={busy}
        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-foreground/90 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
        Start offer
      </button>
    </div>
  );
}