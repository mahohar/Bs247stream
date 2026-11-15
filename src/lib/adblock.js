// Ad blocker detection — cosmetic filtering (CSS hide) par based.
// Network fail / slow DNS / CSP ki wajah se galat popup nahi aata,
// aur blocker band karte hi detection turant "clear" ho jati hai.

const BAIT_CLASSES = [
  "adsbox",
  "ad-banner",
  "ad-placement",
  "ad-slot",
  "text-ad",
  "sponsored-ad",
  "pub_300x250",
  "ad-container",
  "adsbygoogle",
];

const PROBE_STYLE =
  "position:absolute!important;left:-9999px!important;top:-9999px!important;width:300px!important;height:250px!important;pointer-events:none!important;";

const MEASURE_DELAY = 250;

function isVisible(el) {
  try {
    const style = window.getComputedStyle(el);
    return (
      el.offsetHeight > 0 &&
      el.clientHeight > 0 &&
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      style.visibility !== "collapse" &&
      Number(style.opacity) !== 0
    );
  } catch (e) {
    return false;
  }
}

// Ek saaf div hamesha visible rehta hai; blocker sirf ad-like classes ko hide karta hai.
// Control bhi hide ho jaye (measurement fail) to koi verdict nahi dete = false positive se bacho.
function cssBaitBlocked() {
  return new Promise((resolve) => {
    if (typeof document === "undefined" || !document.body) return resolve(false);

    const control = document.createElement("div");
    control.id = "bs247-probe-control";
    control.style.cssText = PROBE_STYLE;

    const baits = BAIT_CLASSES.map((name) => {
      const el = document.createElement("div");
      el.className = name;
      el.setAttribute("aria-hidden", "true");
      el.style.cssText = PROBE_STYLE;
      return el;
    });

    document.body.append(control, ...baits);

    window.setTimeout(() => {
      const controlVisible = isVisible(control);
      const hiddenBaits = baits.reduce((n, el) => n + (isVisible(el) ? 0 : 1), 0);

      control.remove();
      baits.forEach((el) => el.remove());

      resolve(controlVisible && hiddenBaits >= 2);
    }, MEASURE_DELAY);
  });
}

// Ads script load ho gaya => pakka ad blocker nahi hai. Ye sirf "pass" signal hai,
// fail hone par hum blocker nahi maante (isliye band karne par popup atakta nahi).
function adsScriptReachable(timeout = 2200) {
  return new Promise((resolve) => {
    if (typeof document === "undefined") return resolve(false);
    if (typeof navigator !== "undefined" && navigator.onLine === false) return resolve(false);
    if (typeof window !== "undefined" && window.adsbygoogle) return resolve(true);

    const script = document.createElement("script");
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      script.remove();
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), timeout);

    script.async = true;
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
    script.onload = () => finish(true);
    script.onerror = () => finish(false);
    document.head.appendChild(script);
  });
}

export function detectAdBlock() {
  return cssBaitBlocked();
}

// Blocked tab hi jab ads script reachable na ho AUR ad-like elements hide ho rahe hain.
// Do baar measure, taaki ek transient glitch popup na khol de.
export async function confirmAdBlock() {
  // Normal visits do not download an unrelated ad SDK alongside live banners.
  if (!(await cssBaitBlocked())) return false;
  if (!(await cssBaitBlocked())) return false;
  return !(await adsScriptReachable());
}