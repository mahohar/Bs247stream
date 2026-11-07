import { useEffect, useRef } from "react";

// Adsterra / third-party banner code ko isolated iframe me chalata hai,
// taaki script page ke DOM ya layout ko na tode.
export default function AdCode({ code, height = 100 }) {
  const ref = useRef(null);

  useEffect(() => {
    const frame = ref.current;
    if (!frame || !code) return;
    const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;display:flex;align-items:center;justify-content:center;height:100%}img,iframe{max-width:100%}</style></head><body>${code}</body></html>`;
    frame.srcdoc = doc;
  }, [code]);

  if (!code) return null;

  return (
    <iframe
      ref={ref}
      title="Advertisement"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      scrolling="no"
      className="w-full border-0 block"
      style={{ height: `${Math.max(50, Number(height) || 100)}px` }}
    />
  );
}