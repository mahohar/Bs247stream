import { adCodeDetails, declaredAdSize } from "@/lib/adPresets";

const RUNTIME = `
(function () {
  // Sandboxed frames cannot use cookies/storage. Report them as unavailable,
  // rather than letting a provider's capability probe crash the whole ad.
  try { void document.cookie; } catch (_) {
    Object.defineProperty(document, 'cookie', { get: function () { return ''; }, set: function () {} });
  }
  ['localStorage', 'sessionStorage'].forEach(function (key) {
    try { void window[key].length; } catch (_) {
      Object.defineProperty(window, key, { value: {
        length: 0, key: function () { return null; }, getItem: function () { return null; },
        setItem: function () {}, removeItem: function () {}, clear: function () {}
      } });
    }
  });
  var root, space, pending = false, failed = false, last = '';
  var loaded = new WeakSet();
  function report() {
    pending = false;
    if (!root || !space) return;
    var vw = document.documentElement.clientWidth || 320;
    var w = Math.max(root.offsetWidth, root.scrollWidth, 1);
    var h = Math.max(root.offsetHeight, root.scrollHeight, 1);
    var scale = Math.min(1, vw / w);
    var width = Math.floor(w * scale), height = Math.ceil(h * scale);
    var transform = 'scale(' + scale + ')';
    if (root.style.transform !== transform) root.style.transform = transform;
    if (space.style.width !== width + 'px') space.style.width = width + 'px';
    if (space.style.height !== height + 'px') space.style.height = height + 'px';
    var ready = !!root.innerText.trim();
    root.querySelectorAll('iframe,img,video,object,embed').forEach(function (el) {
      if (loaded.has(el) || (el.tagName === 'IMG' && el.complete && el.naturalWidth > 0)) ready = true;
    });
    var signature = width + 'x' + height + ':' + ready + ':' + failed;
    if (signature === last) return;
    last = signature;
    parent.postMessage({ __bsAd: true, height: height, ready: ready, failed: failed }, '*');
  }
  function schedule() {
    if (!pending) { pending = true; requestAnimationFrame(report); }
  }
  document.addEventListener('load', function (event) {
    if (root && root.contains(event.target)) { loaded.add(event.target); schedule(); }
  }, true);
  window.addEventListener('error', function (event) {
    if (event.target && event.target.tagName === 'SCRIPT' && event.target.src) { failed = true; schedule(); }
  }, true);
  window.addEventListener('resize', schedule);
  document.addEventListener('DOMContentLoaded', function () {
    root = document.getElementById('bs-ad-root');
    space = document.getElementById('bs-ad-space');
    if (window.ResizeObserver) new ResizeObserver(schedule).observe(root);
    // Watch inserted content only, not the sizing styles written by report().
    new MutationObserver(schedule).observe(root, { childList: true, subtree: true, characterData: true });
    schedule();
  });
})();
`;

export function buildAdDocument(code) {
  const { width, height } = declaredAdSize(code);
  const normalized = String(code || "").replace(/\b(src|href)\s*=\s*(["'])(?:https?:)?\/\//gi, '$1=$2https://');
  const source = adCodeDetails(code).scriptUrl;
  const origin = /^https:\/\//i.test(source) ? new URL(source).origin : "";
  const pageUrl = typeof window === "undefined" ? "" : (window.location.origin + window.location.pathname).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><base href="${pageUrl}" target="_blank">${origin ? `<link rel="preconnect" href="${origin}">` : ""}<style>
html,body{margin:0;padding:0;background:transparent;overflow:hidden}
#bs-ad-space{position:relative;width:100%;margin:0 auto}
#bs-ad-root{position:absolute;top:0;left:0;display:flow-root;width:${width ? `${width}px` : "100%"};min-height:${height || 0}px;transform-origin:top left}
img,iframe{border:0}img{height:auto;max-width:100%}
</style><script>${RUNTIME}</script></head><body><div id="bs-ad-space"><div id="bs-ad-root">${normalized}</div></div></body></html>`;
}