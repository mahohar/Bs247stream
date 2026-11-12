import { useEffect, useRef, useState } from "react";

// Ad code ke andar jo width/height declare hoti hai (Adsterra atOptions etc.) use padho
function declaredSize(code) {
  const text = String(code || "");
  const pick = (key) => {
    const m = new RegExp(`${key}['"]?\\s*[:=]\\s*["']?(\\d{2,4})`, "i").exec(text);
    return m ? Number(m[1]) : 0;
  };
  return { width: pick("width"), height: pick("height") };
}

// iframe ke andar chalta hai: ad ka asli size naapo, chhoti screen par shrink karo,
// aur height parent ko bhejo — isliye ad kabhi crop nahi hota.
const RUNTIME = `
(function () {
  var root = document.getElementById('bs-ad-root');
  if (!root) return;
  var last = '';
  function report() {
    var vw = document.documentElement.clientWidth || 320;
    root.style.transform = 'none';
    var rect = root.getBoundingClientRect();
    var w = Math.max(root.scrollWidth || 0, Math.round(rect.width) || 0);
    var h = Math.max(root.scrollHeight || 0, Math.round(rect.height) || 0);
    if (!w) return;
    var scale = w > vw ? vw / w : 1;
    root.style.transformOrigin = 'top center';
    root.style.transform = scale < 1 ? 'scale(' + scale + ')' : 'none';
    var outH = Math.max(1, Math.ceil(h * scale));
    var outW = Math.ceil(w * scale);
    var sig = outH + 'x' + outW;
    if (sig === last) return;
    last = sig;
    try { parent.postMessage({ __bsAd: true, height: outH, width: outW }, '*'); } catch (e) {}
  }
  var ticks = 0;
  var loop = setInterval(function () { report(); if (++ticks > 40) clearInterval(loop); }, 500);
  window.addEventListener('load', report);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(report);
    ro.observe(root);
    var watch = function () {
      Array.prototype.forEach.call(root.querySelectorAll('iframe,img'), function (el) {
        try { ro.observe(el); } catch (e) {}
      });
      report();
    };
    watch();
    new MutationObserver(watch).observe(root, { childList: true, subtree: true });
  }
  setTimeout(report, 1500);
  setTimeout(report, 4000);
})();
`;

function buildDoc(code) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;padding:0;background:transparent;overflow:hidden}
body{text-align:center}
#bs-ad-root{display:inline-block;vertical-align:top}
img,iframe{max-width:none;border:0}
</style></head><body><div id="bs-ad-root">${code}</div><script>${RUNTIME}</script></body></html>`;
}

export default function AdCode({ code, height = 100 }) {
  const ref = useRef(null);
  const declared = declaredSize(code);
  const fallback = Math.max(60, Number(height) || 0, declared.height || 0);
  const [frameHeight, setFrameHeight] = useState(fallback);

  useEffect(() => {
    const frame = ref.current;
    if (!frame || !code) return;
    const blob = new Blob([buildDoc(code)], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    frame.src = url;
    return () => URL.revokeObjectURL(url);
  }, [code]);

  useEffect(() => {
    setFrameHeight(fallback);
  }, [fallback]);

  // Andar se aaya hua asli size — ad jitni badi ho utni jagah milti hai
  useEffect(() => {
    const onMessage = (event) => {
      const data = event.data;
      if (!data || data.__bsAd !== true) return;
      if (!ref.current || event.source !== ref.current.contentWindow) return;
      const next = Math.min(1200, Math.max(40, Math.round(Number(data.height) || 0)));
      if (next) setFrameHeight(next);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!code) return null;

  return (
    <iframe
      ref={ref}
      title="Advertisement"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
      scrolling="no"
      className="block w-full border-0 bg-transparent"
      style={{ height: `${frameHeight}px` }}
    />
  );
}