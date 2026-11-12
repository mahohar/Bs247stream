import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, ExternalLink, Loader2, RotateCw, ShieldCheck, X } from "lucide-react";

// In-app offer browser.
// - Portal se document.body me render hota hai, isliye page ke transform/animation ke andar
//   phase kar ke layout hilta nahi.
// - iframe sandbox me top-navigation band hai: ad page hamari site ko hijack nahi kar sakta.
// - Body scroll lock, isliye peeche ka page scroll/hang nahi hota.
export default function OfferViewer({ open, url, title, seconds, onClose }) {
  const [left, setLeft] = useState(0);
  const [nonce, setNonce] = useState(0);
  const startRef = useRef(0);

  // Timer sirf open hone par ek baar set hota hai — parent re-render se reset nahi hota
  useEffect(() => {
    if (!open) return;
    startRef.current = Date.now();
    setLeft(Math.max(0, Number(seconds) || 0));
    setNonce(0);
  }, [open, url]);

  useEffect(() => {
    if (!open || left <= 0) return;
    const t = setTimeout(() => {
      const elapsed = Math.round((Date.now() - startRef.current) / 1000);
      setLeft(Math.max(0, (Number(seconds) || 0) - elapsed));
    }, 1000);
    return () => clearTimeout(t);
  }, [open, left, seconds]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !url) return null;

  return createPortal(
    <div className="fixed inset-0 z-[999] flex flex-col bg-background">
      <div className="flex items-center gap-1.5 border-b border-white/[0.08] px-2.5 py-2 sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold tracking-tight">{title || "Sponsored offer"}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
            {left > 0 ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-primary" /> Verifying — {left}s left
              </>
            ) : (
              <>
                <ShieldCheck className="h-3 w-3 text-primary" /> Done — close and claim your credit
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNonce((n) => n + 1)}
          aria-label="Reload offer"
          className="shrink-0 rounded-lg border border-white/12 p-1.5 text-muted-foreground transition-colors hover:text-primary"
        >
          <RotateCw className="h-4 w-4" />
        </button>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/12 px-2 py-1.5 text-[11px] font-semibold text-foreground/80"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Tab
        </a>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close offer"
          className="shrink-0 rounded-lg border border-white/12 p-1.5 text-foreground/80"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden bg-white">
        <iframe
          key={nonce}
          src={url}
          title={title || "Offer"}
          className="h-full w-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals"
          referrerPolicy="no-referrer"
          allow="clipboard-write; fullscreen"
        />
      </div>

      <div className="flex items-start gap-1.5 border-t border-white/[0.08] px-3 py-2">
        <AlertTriangle className="mt-px h-3 w-3 shrink-0 text-amber-400" />
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Page blank ya atka dikhe to Reload ya Tab button dabaiye — credit dono me count hota hai.
        </p>
      </div>
    </div>,
    document.body
  );
}