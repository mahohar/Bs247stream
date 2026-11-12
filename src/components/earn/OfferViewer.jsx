import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, ExternalLink, Loader2, MousePointerClick, RotateCw, X } from "lucide-react";

// In-app offer browser.
// - Portal se document.body me render hota hai, isliye page ke transform/animation ke andar
//   phase kar ke layout hilta nahi.
// - iframe sandbox me top-navigation band hai: ad page hamari site ko hijack nahi kar sakta.
// - Body scroll lock, isliye peeche ka page scroll/hang nahi hota.
// - Timer user ko nahi dikhta. Click anivarya hai: "Click karke offer kholen" button real click
//   (naya tab) karta hai aur us click ko server par record karta hai — claim tabhi khulta hai.
export default function OfferViewer({ open, url, title, seconds, clicks = 0, onClickConfirmed, onClose }) {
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

  // Real user gesture: naya tab khulta hai (yahi click count hota hai) aur server par
  // click confirm ho jata hai — bina iske claim reject hota hai.
  const doClick = () => {
    window.open(url, "_blank", "noopener,noreferrer");
    onClickConfirmed?.();
  };

  return createPortal(
    <div className="fixed inset-0 z-[999] flex flex-col bg-background">
      <div className="flex items-center gap-1.5 border-b border-white/[0.08] px-2.5 py-2 sm:px-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold tracking-tight">{title || "Sponsored offer"}</p>
          <p className="mt-0.5 flex items-start gap-1 text-[10px] font-semibold text-amber-300">
            <MousePointerClick className="mt-px h-3 w-3 shrink-0" />
            <span>Offer ke upar click karna anivarya hai — click ke bina credit nahi milta</span>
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
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 p-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <p className="min-w-0 flex-1 text-[10px] leading-relaxed text-amber-200">
            Neeche wale button se click karke offer kholen — click record hone ke baad hi credit claim hota hai.
          </p>
          {left > 0 && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-amber-300" />}
        </div>

        <button
          type="button"
          onClick={doClick}
          className={`mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold transition-opacity hover:opacity-90 ${
            clicks > 0
              ? "border border-primary/40 bg-primary/10 text-primary"
              : "bg-primary text-primary-foreground"
          }`}
        >
          {clicks > 0 ? <Check className="h-4 w-4" /> : <MousePointerClick className="h-4 w-4" />}
          {clicks > 0 ? `Click ho gaya (${clicks}) — ek aur click karein` : "Click karke offer kholen"}
        </button>
      </div>
    </div>,
    document.body
  );
}