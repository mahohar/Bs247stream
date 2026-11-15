export const AD_FRAME_RUNTIME = `
(function () {
  // Advertisers can probe storage without crashing an opaque-origin frame.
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
  function hasContent(node) {
    if (node.innerText && node.innerText.trim()) return true;
    return Array.from(node.querySelectorAll('img,video,iframe,object,embed')).some(function (el) {
      if (!el.getBoundingClientRect().width || !el.getBoundingClientRect().height) return false;
      if (el.tagName === 'IMG') return el.complete && el.naturalWidth > 0;
      if (el.tagName === 'IFRAME') {
        var src = el.getAttribute('src') || '';
        // An empty about:blank iframe firing load is not an advertisement.
        if (src && !/^about:blank/i.test(src)) return loaded.has(el);
        try { return !!el.contentDocument && !!el.contentDocument.body && hasContent(el.contentDocument.body); }
        catch (_) { return false; }
      }
      return el.tagName === 'VIDEO' ? el.readyState >= 2 : loaded.has(el);
    });
  }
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
    var ready = hasContent(root);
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
    new MutationObserver(schedule).observe(root, {
      childList: true, subtree: true, characterData: true, attributes: true,
      attributeFilter: ['src', 'width', 'height', 'style', 'class']
    });
    schedule();
  });
})();
`;