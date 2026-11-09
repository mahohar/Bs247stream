// Ad blocker detect karne ka simple, reliable test:
// ek chhota "ad" jaisa element page par lagta hai — ad blocker usko hide kar deta hai.
export function detectAdBlock(timeout = 350) {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve(false);

    const el = document.createElement("div");
    el.className = "adsbox ad-banner ad-placement sponsored-ad ad-slot";
    el.setAttribute("aria-hidden", "true");
    el.style.cssText =
      "position:fixed;left:-9999px;top:0;width:300px;height:250px;pointer-events:none;opacity:0.01;";
    el.innerHTML = "&nbsp;";
    document.body.appendChild(el);

    setTimeout(() => {
      const style = window.getComputedStyle(el);
      const hidden =
        el.offsetHeight === 0 ||
        el.clientHeight === 0 ||
        el.offsetParent === null ||
        style.display === "none" ||
        style.visibility === "hidden";
      el.remove();
      resolve(hidden);
    }, timeout);
  });
}