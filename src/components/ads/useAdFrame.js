import { useEffect, useMemo, useRef, useState } from "react";
import { declaredAdSize } from "@/lib/adPresets";
import { buildAdDocument } from "@/lib/adDocument";

export default function useAdFrame(code) {
  const ref = useRef(null);
  const [nonce, setNonce] = useState(0);
  const [height, setHeight] = useState(declaredAdSize(code).height || 80);
  const [status, setStatus] = useState("loading");
  const doc = useMemo(() => buildAdDocument(code), [code]);
  useEffect(() => {
    setStatus("loading");
    const frame = ref.current;
    const size = declaredAdSize(code);
    setHeight(size.height || 80);
    const measure = () => {
      if (size.width && size.height && frame?.clientWidth) {
        setHeight(Math.ceil(size.height * Math.min(1, frame.clientWidth / size.width)));
      }
    };
    measure();
    const observer = window.ResizeObserver ? new ResizeObserver(measure) : null;
    if (frame) observer?.observe(frame);
    const timeout = setTimeout(() => setStatus((s) => s === "loading" ? "empty" : s), 12000);
    const onMessage = (event) => {
      const data = event.data;
      if (event.source !== frame?.contentWindow || data?.__bsAd !== true) return;
      const next = Number(data.height);
      if (data.ready && Number.isFinite(next) && next > 0 && next <= 10000) setHeight(next);
      if (data.ready) { setStatus("ready"); clearTimeout(timeout); }
      else if (data.failed) { setStatus("error"); clearTimeout(timeout); }
    };
    window.addEventListener("message", onMessage);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect(); clearTimeout(timeout);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("resize", measure);
    };
  }, [code, nonce]);
  return { ref, doc, height, status, nonce, retry: () => setNonce((n) => n + 1) };
}