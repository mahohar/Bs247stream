// Ad blocker detection — teen independent signals, jaise extension karta hai:
// 1) class bait (uBlock / AdGuard cosmetic filtering)
// 2) injected ad script (network / DNS blocking) + window.adsbygoogle check
// 3) extension markers (AdBlock style tag)
const BAIT_CLASS =
  "adsbox Ad-Container ad-banner ad-placement sponsored-ad ad-slot pub_300x250 banner_ad adsbygoogle";
const AD_SCRIPT = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";

function baitHidden(timeout = 400) {
  return new Promise((resolve) => {
    if (typeof document === "undefined" || !document.body) return resolve(false);

    const el = document.createElement("div");
    el.className = BAIT_CLASS;
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("data-ad-manager-id", "1");
    el.setAttribute("data-adblockkey", "200");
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

// Ad script inject karke dekho — load na ho ya adsbygoogle na bane to blocker hai
function adScriptBlocked(timeout = 2500) {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve(false);
    if (typeof navigator !== "undefined" && navigator.onLine === false) return resolve(false);

    const script = document.createElement("script");
    let done = false;
    const finish = (blocked) => {
      if (done) return;
      done = true;
      script.remove();
      resolve(blocked);
    };
    const timer = setTimeout(() => finish(false), timeout);

    script.async = true;
    script.src = AD_SCRIPT;
    script.onload = () => {
      clearTimeout(timer);
      finish(typeof window.adsbygoogle === "undefined");
    };
    script.onerror = () => {
      clearTimeout(timer);
      finish(true);
    };
    document.head.appendChild(script);
  });
}

// AdBlock / AdBlock Plus jaisi extensions page par ye marker chhod deti hain
function extensionMarker() {
  try {
    return !!(
      document.getElementById("stndz-style") ||
      document.querySelector('[class*="adblock" i][style*="display: none"]')
    );
  } catch (e) {
    return false;
  }
}

export function detectAdBlock(timeout = 400) {
  return baitHidden(timeout);
}

// Do baar check — ek baar ka glitch popup na khol de
export async function confirmAdBlock() {
  if (extensionMarker()) return true;
  if (await baitHidden()) {
    if (await baitHidden(300)) return true;
  }
  return await adScriptBlocked();
}