// Ad blocker detection — two independent signals so it works on
// class-hiding blockers (uBlock/AdGuard) and script/network blockers (Brave, DNS).
const BAIT_CLASS = "adsbox ad-banner ad-placement sponsored-ad ad-slot pub_300x250 banner_ad";
const AD_SCRIPT = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";

function baitHidden(timeout = 400) {
  return new Promise((resolve) => {
    if (typeof document === "undefined" || !document.body) return resolve(false);

    const el = document.createElement("div");
    el.className = BAIT_CLASS;
    el.setAttribute("aria-hidden", "true");
    // absolute (fixed nahi) — fixed elements ka measurement unreliable hota hai
    el.style.cssText =
      "position:absolute;left:-9999px;top:-9999px;width:300px;height:250px;pointer-events:none;";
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

// Blockers that work at the network level (Brave shields, DNS/adguard) leave the
// bait element alone but kill the request for an ad script instead.
async function scriptBlocked(timeout = 2500) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    await fetch(AD_SCRIPT, {
      mode: "no-cors",
      cache: "no-store",
      redirect: "follow",
      signal: controller.signal,
    });
    return false;
  } catch (err) {
    if (err && err.name === "AbortError") return false;
    return true;
  } finally {
    clearTimeout(timer);
  }
}

export function detectAdBlock(timeout = 400) {
  return baitHidden(timeout);
}

// Do baar check — ek baar ka glitch popup na khol de
export async function confirmAdBlock() {
  const bait = await baitHidden();
  if (bait && (await baitHidden(300))) return true;
  return await scriptBlocked();
}