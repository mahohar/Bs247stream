import { adCodeDetails, declaredAdSize } from "@/lib/adPresets";

import scopedAdCode from "@/lib/scopedAdCode";
import { AD_FRAME_RUNTIME } from "@/lib/adFrameRuntime";

export function buildAdDocument(code) {
  const { width, height } = declaredAdSize(code);
  const normalized = scopedAdCode(code).replace(/\b(src|href)\s*=\s*(["'])(?:https?:)?\/\//gi, '$1=$2https://');
  const source = adCodeDetails(code).scriptUrl;
  const origin = /^https:\/\//i.test(source) ? new URL(source).origin : "";
  const pageUrl = typeof window === "undefined" ? "" : (window.location.origin + window.location.pathname).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><base href="${pageUrl}" target="_blank">${origin ? `<link rel="preconnect" href="${origin}">` : ""}<style>
html,body{margin:0;padding:0;background:transparent;overflow:hidden}
#bs-ad-space{position:relative;width:100%;margin:0 auto}
#bs-ad-root{position:absolute;top:0;left:0;display:flow-root;width:${width ? `${width}px` : "100%"};min-height:${height || 0}px;transform-origin:top left}
img,iframe{border:0}img{height:auto;max-width:100%}
</style><script>${AD_FRAME_RUNTIME}</script></head><body><div id="bs-ad-space"><div id="bs-ad-root">${normalized}</div></div></body></html>`;
}