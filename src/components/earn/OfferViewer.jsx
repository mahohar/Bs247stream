import { useEffect, useState } from "react";
import { ExternalLink, X, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";

export default function OfferViewer({ open, url, title, seconds, onClose }) {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!open) return;
    setLeft(Math.max(0, Number(seconds) || 0));
  }, [open, seconds, url]);

  useEffect(() => {
    if (!open || left <= 0) return;
    const t = setTimeout(() => setLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(t);
  }, [open, left]);

  if (!open || !url) return null;

  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-background">
      <div className="flex items-center gap-2 border-b border-white/[0.08] px-3 py-2.5 sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold tracking-tight">{title || "Sponsored offer"}</p>
          <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <ShieldCheck className="h-3 w-3 text-primary" />
            {left > 0 ? `Verify ho raha hai — ${left}s bache` : "Time poora — band karke claim karein"}
          </p>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] font-semibold text-foreground/80"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Naya tab
        </a>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close offer"
          className="shrink-0 rounded-lg border border-white/15 p-1.5 text-muted-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="relative flex-1 bg-white">
        <iframe
          src={url}
          title={title || "Offer"}
          className="h-full w-full border-0"
          referrerPolicy="no-referrer-when-downgrade"
          allow="clipboard-write; fullscreen"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3">
          <span className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-full bg-slate-900/90 px-3 py-1.5 text-[10px] text-white">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            Page blank ya atka dikhe to upar “Naya tab” se kholein — verify dono me chalta hai.
          </span>
        </div>
      </div>

      {left > 0 && (
        <div className="flex items-center justify-center gap-1.5 border-t border-white/[0.08] px-3 py-2 text-[11px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> Offer page par bane rahein, phir claim karein
        </div>
      )}
    </div>
  );
}