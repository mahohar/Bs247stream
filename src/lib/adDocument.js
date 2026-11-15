import { declaredAdSize } from "@/lib/adPresets";

const RUNTIME = `
(function () {
  var root, space;
  var last = '', pending = false, failed = false;
  function report() {
    pending = false;
    if (!root || !space) return;
    var vw = document.documentElement.clientWidth || 320;
    var w = Math.max(root.offsetWidth, root.scrollWidth, 1);
    var h = Math.max(root.offsetHeight, root.scrollHeight, 1);
    var scale = Math.min(1, vw / w);
    var width = Math.floor(w * scale);
    var height = Math.ceil(h * scale);
    var transform = 'scale(' + scale + ')';
    if (root.style.transform !== transform) root.style.transform = transform;
    if (space.style.width !== width + 'px') space.style.width = width + 'px';
    if (space.style.height !== height + 'px') space.style.height = height + 'px';
    var ready = !!root.querySelector('iframe,img,video,object,embed') || !!root.innerText.trim();
    var signature = width + 'x' + height + ':' + ready + ':' + failed;
    if (signature === last) return;
    last = signature;
    parent.postMessage({ __bsAd: true, width: width, height: height, ready: ready, failed: failed }, '*');
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(report);
  }
  var ro = window.ResizeObserver ? new ResizeObserver(schedule) : null;
  function watch() {
    root = root || document.getElementById('bs-ad-root');
    space = space || document.getElementById('bs-ad-space');
    if (!root || !space) return;
    if (ro) {
      ro.observe(root);
      root.querySelectorAll('iframe,img,video,div').forEach(function (el) { ro.observe(el); });
    }
    schedule();
  }
  window.addEventListener('error', function (event) {
    if (event.target && event.target.tagName === 'SCRIPT' && event.target.src) { failed = true; schedule(); }
  }, true);
  window.addEventListener('resize', schedule);
  window.addEventListener('load', watch);
  document.addEventListener('DOMContentLoaded', function () {
    watch();
    new MutationObserver(watch).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['width','height','style'] });
  });
  [250, 1000, 3000, 10000].forEach(function (delay) { setTimeout(watch, delay); });
})();
`;

export function buildAdDocument(code) {
  const { width, height } = declaredAdSize(code);
  const normalized = String(code || "").replace(/\b(src|href)\s*=\s*(["'])(?:https?:)?\/\//gi, '$1=$2https://');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>
html,body{margin:0;padding:0;background:transparent;overflow:hidden}
#bs-ad-space{position:relative;width:100%;margin:0 auto}
#bs-ad-root{position:absolute;top:0;left:0;display:flow-root;width:${width ? `${width}px` : "100%"};min-height:${height || 0}px;transform-origin:top left}
img,iframe{border:0}img{height:auto}
</style><script>${RUNTIME}</script></head><body><div id="bs-ad-space"><div id="bs-ad-root">${normalized}</div></div></body></html>`;
}