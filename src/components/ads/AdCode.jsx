import { useEffect } from "react";
import useAdFrame from "@/components/ads/useAdFrame";
import AdStatus from "@/components/ads/AdStatus";

export default function AdCode({ code, diagnostics = false, onReady }) {
  const { ref, doc, height, status, nonce, retry } = useAdFrame(code);
  useEffect(() => { if (status === "ready") onReady?.(); }, [status, onReady]);
  if (!code) return null;
  return (
    <div className="relative w-full min-w-0 overflow-hidden">
      <iframe key={nonce} ref={ref} srcDoc={doc} title="Advertisement" loading="eager"
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
        referrerPolicy="strict-origin-when-cross-origin" scrolling="no"
        className="block w-full border-0 bg-transparent" style={{ height: `${height}px` }} />
      <AdStatus status={status} diagnostics={diagnostics} onRetry={retry} />
    </div>
  );
}