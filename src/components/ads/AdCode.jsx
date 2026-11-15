import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { declaredAdSize } from "@/lib/adPresets";
import { buildAdDocument } from "@/lib/adDocument";

export default function AdCode({ code, diagnostics = false }) {
  const ref = useRef(null);
  const doc = useMemo(() => buildAdDocument(code), [code]);
  const [height, setHeight] = useState(declaredAdSize(code).height || 80);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    setHeight(declaredAdSize(code).height || 80);
    setStatus("loading");
    const frame = ref.current;
    let measuredWidth = 0;
    const measure = () => {
      if (!frame || frame.clientWidth === measuredWidth) return;
      measuredWidth = frame.clientWidth;
      const size = declaredAdSize(code);
      if (size.width && size.height) setHeight(Math.ceil(size.height * Math.min(1, measuredWidth / size.width)));
    };
    const observer = new ResizeObserver(measure);
    if (frame) observer.observe(frame);
    const onMessage = (event) => {
      const data = event.data;
      if (event.source !== frame?.contentWindow || data?.__bsAd !== true) return;
      const next = Number(data.height);
      if (Number.isFinite(next) && next > 0 && next <= 10000) setHeight(next);
      if (data.failed) setStatus("error");
      else if (data.ready) setStatus("ready");
    };
    window.addEventListener("message", onMessage);
    const timeout = setTimeout(() => setStatus((s) => s === "loading" ? "empty" : s), 20000);
    return () => { observer.disconnect(); window.removeEventListener("message", onMessage); clearTimeout(timeout); };
  }, [code]);
  if (!code) return null;
  return (
    <div className="relative w-full min-w-0 overflow-hidden">
      {status === "loading" && <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-muted-foreground"><Loader2 aria-label="Loading advertisement" className="h-4 w-4 animate-spin" /></div>}
      <iframe ref={ref} srcDoc={doc} title="Advertisement" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms" scrolling="no" className="block w-full border-0 bg-transparent" style={{ height: `${height}px` }} />
      {diagnostics && (status === "error" || status === "empty") && <p role="status" className="mt-2 text-xs text-destructive">{status === "error" ? "The provider script failed to load. Check the script URL, browser blocking and your ad unit." : "No visible creative detected yet. Check your provider's domain approval and ad availability; a loaded frame is not proof of an impression."}</p>}
    </div>
  );
}