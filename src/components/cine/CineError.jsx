import { AlertTriangle, RotateCw } from "lucide-react";

// Upstream (MovieLinkBD / network) ke 5xx ko seedha "HTTP 500" dikhane ke bajaye
// saaf message aur retry deta hai.
const BUSY = /HTTP\s*5\d\d|status code 5\d\d|internal server|bad gateway|gateway timeout|failed to fetch|networkerror|network request failed|timeout|unavailable/i;

export default function CineError({ error, onRetry, className = "" }) {
  const raw = String(error?.response?.data?.error || error?.message || "").trim();
  const message = !raw || BUSY.test(raw) ? "The source is busy right now. Please try again." : raw;
  return (
    <div role="alert" className={`rounded-xl border border-destructive/30 bg-destructive/5 p-4 ${className}`}>
      <p className="flex items-start gap-2 text-sm font-medium text-destructive">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={() => onRetry()}
          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <RotateCw className="h-3.5 w-3.5" /> Try again
        </button>
      )}
    </div>
  );
}