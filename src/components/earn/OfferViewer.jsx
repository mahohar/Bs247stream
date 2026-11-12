import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, ExternalLink, Loader2, MousePointerClick, RotateCw, ShieldCheck, X } from "lucide-react";

// In-app offer browser.
// - Portal se document.body me render hota hai, isliye page ke transform/animation ke andar
//   phase kar ke layout hilta nahi.
// - iframe sandbox me top-navigation band hai: ad page hamari site ko hijack nahi kar sakta.
// - Body scroll lock, isliye peeche ka page scroll/hang nahi hota.
// - Timer user ko nahi dikhta, sirf "click karna anivarya hai" instruction dikhti hai.
export default function OfferViewer({ open, url, title, seconds, onClose }) {
  const [left, setLeft] = useState(0);
  const [nonce, setNonce] = useState(0);
  const startRef = useRef(0);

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
          <p className="mt-0.5 flex items-start gap-1 text-[10px] font-semibold text-amber-300">
            <MousePointerClick className="mt-px h-3 w-3 shrink-0" />
            <span>Is page par click karna anivarya hai — click ke bina credit nahi milta</span>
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

      <div className="border-t border-white/[0.08] px-3 py-2.5">
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-2.5">
          <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-amber-400" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold leading-relaxed text-amber-200">
              Page khulne ke baad upar ad / banner par ek baar click karein.
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-amber-200/80">
              Click ke bina ye visit count nahi hoti. Page blank ya atka dikhe to Reload ya “Tab” dabaiye.
            </p>
          </div>
          <span className="ml-auto hidden shrink-0 items-center gap-1 text-[10px] text-muted-foreground sm:flex">
            {left > 0 ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin text-primary" /> Verifying
              </>
            ) : (
              <>
                <ShieldCheck className="h-3 w-3 text-primary" /> Ready
              </>
            )}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}