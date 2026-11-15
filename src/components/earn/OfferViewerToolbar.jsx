import { ExternalLink, RotateCw, X } from "lucide-react";

export default function OfferViewerToolbar({ url, title, active, onRetry, onBrowser, onClose }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-3 pb-2 pt-[calc(var(--safe-top)+0.5rem)] sm:px-4">
      <p className="min-w-0 flex-1 truncate text-sm font-semibold">{title || "Sponsored offer"}</p>
      <button type="button" onClick={onRetry} disabled={!active} aria-label="Reload offer" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground disabled:opacity-40"><RotateCw className="h-4 w-4" /></button>
      <a href={url} target="_blank" rel="noopener sponsored" onClick={onBrowser} className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-border px-2 text-xs font-semibold"><ExternalLink className="h-4 w-4" /> Open browser</a>
      <button type="button" onClick={onClose} aria-label="Close offer" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border"><X className="h-4 w-4" /></button>
    </div>
  );
}