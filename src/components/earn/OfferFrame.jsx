import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export default function OfferFrame({ url, title, nonce, active }) {
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    setStatus("loading");
    if (!active) return;
    const timer = setTimeout(() => setStatus((s) => s === "loading" ? "slow" : s), 12000);
    return () => clearTimeout(timer);
  }, [url, nonce, active]);
  return (
    <div className="relative min-h-0 flex-1 overflow-hidden bg-background">
      {active ? <iframe key={`${url}:${nonce}`} src={url} title={title || "Sponsored offer"}
        loading="eager" className="block h-full w-full border-0 bg-background"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
        referrerPolicy="strict-origin-when-cross-origin" allow="clipboard-write; fullscreen"
        onLoad={() => setStatus("loaded")} onError={() => setStatus("error")} /> : null}
      {!active && <div className="flex h-full items-center justify-center p-6 text-center text-sm text-muted-foreground">Tap “Open offer” below to load the sponsor page.</div>}
      {active && status === "loading" && <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/80"><Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading offer" /></div>}
      {active && (status === "slow" || status === "error") && <div role="status" className="absolute inset-x-3 top-3 rounded-xl border border-border bg-card p-3 text-sm text-foreground">{status === "error" ? "The sponsor page could not load." : "The sponsor is taking longer than usual."} Use Retry or Open browser above. Your current attempt is kept.</div>}
    </div>
  );
}