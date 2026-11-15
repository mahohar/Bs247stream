import { Loader2, RotateCw } from "lucide-react";

export default function AdStatus({ status, diagnostics, onRetry }) {
  if (status === "ready") return null;
  if (status === "loading") return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-muted-foreground">
      <Loader2 aria-label="Loading advertisement" className="h-4 w-4 animate-spin" />
    </div>
  );
  return (
    <div role="status" className="flex flex-wrap items-center justify-center gap-2 border-t border-border bg-card px-2 py-2 text-xs text-muted-foreground">
      <span>{status === "error" ? "Ad could not load." : "The ad provider is taking longer than usual."}</span>
      <button type="button" onClick={onRetry} className="inline-flex min-h-9 items-center gap-1 px-2 text-primary">
        <RotateCw className="h-3.5 w-3.5" /> Retry
      </button>
      {diagnostics && <p className="w-full text-center">Check the provider URL, approved domain, ad availability and browser blocking.</p>}
    </div>
  );
}