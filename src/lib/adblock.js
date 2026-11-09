// Ad blocker detect karne ka simple, reliable test:
// ek chhota "ad" jaisa element page par lagta hai — ad blocker usko hide kar deta hai.
export function detectAdBlock(timeout = 400) {
  return new Promise((resolve) => {
    if (typeof document === "undefined" || !document.body) return resolve(false);

    const el = document.createElement("div");
    el.className = "adsbox ad-banner ad-placement sponsored-ad ad-slot";
    el.setAttribute("aria-hidden", "true");
    // absolute (fixed nahi) — fixed elements ka measurement unreliable hota hai
    el.style.cssText = "position:absolute;left:-9999px;top:-9999px;width:300px;height:250px;pointer-events:none;";
    el.innerHTML = "&nbsp;";
    document.body.appendChild(el);

    setTimeout(() => {
      let hidden = false;
      try {
        const style = window.getComputedStyle(el);
        hidden =
          el.offsetHeight === 0 ||
          el.clientHeight === 0 ||
          style.display === "none" ||
          style.visibility === "hidden" ||
          Number(style.opacity) === 0;
      } catch (e) {
        hidden = false;
      }
      el.remove();
      resolve(hidden);
    }, timeout);
  });
}

// Do baar check — ek baar ka glitch popup na khol de
export async function confirmAdBlock() {
  const first = await detectAdBlock();
  if (!first) return false;
  return await detectAdBlock(300);
}