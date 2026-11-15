import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import OfferFrame from "@/components/earn/OfferFrame";
import OfferViewerToolbar from "@/components/earn/OfferViewerToolbar";
import OfferViewerFooter from "@/components/earn/OfferViewerFooter";
import { warmAdConnections } from "@/components/ads/adConnections";

export default function OfferViewer({ open, url, title, clicks = 0, onClickConfirmed, onClose }) {
  const [active, setActive] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    setActive(false); setNonce(0); setError(false);
    if (!open) return;
    warmAdConnections([url]);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => { if (event.key === "Escape") closeRef.current?.(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [open, url]);
  const recordClick = async () => {
    if (confirming) return;
    setConfirming(true); setError(false);
    const ok = await onClickConfirmed?.();
    setError(ok !== true); setConfirming(false);
  };
  const openOffer = () => { setActive(true); recordClick(); };
  if (!open || !url) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title || "Sponsored offer"} className="fixed inset-0 z-[999] flex h-full h-[100dvh] min-h-0 flex-col bg-background">
      <OfferViewerToolbar url={url} title={title} active={active} onRetry={() => setNonce((n) => n + 1)} onBrowser={recordClick} onClose={onClose} />
      <OfferFrame url={url} title={title} nonce={nonce} active={active} />
      <OfferViewerFooter active={active} clicks={clicks} confirming={confirming} error={error} onOpen={openOffer} />
    </div>, document.body
  );
}