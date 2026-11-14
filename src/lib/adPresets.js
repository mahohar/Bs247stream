// Adsterra ke sabhi display formats — size + ready code template built-in.
// Isliye frame height manually set karne ki zaroorat nahi: code apni size khud batata hai.

export const KEY_PLACEHOLDER = "YOUR_KEY";

export const AD_PRESETS = [
  { id: "banner_320x50", label: "Mobile banner — 320×50", width: 320, height: 50, format: "iframe" },
  { id: "banner_320x100", label: "Large mobile banner — 320×100", width: 320, height: 100, format: "iframe" },
  { id: "banner_300x250", label: "Medium rectangle — 300×250", width: 300, height: 250, format: "iframe" },
  { id: "banner_336x280", label: "Large rectangle — 336×280", width: 336, height: 280, format: "iframe" },
  { id: "banner_468x60", label: "Banner — 468×60", width: 468, height: 60, format: "iframe" },
  { id: "banner_728x90", label: "Leaderboard — 728×90", width: 728, height: 90, format: "iframe" },
  { id: "banner_160x600", label: "Skyscraper — 160×600", width: 160, height: 600, format: "iframe" },
  { id: "banner_300x600", label: "Half page — 300×600", width: 300, height: 600, format: "iframe" },
  { id: "native", label: "Native banner — auto height", width: 0, height: 0, format: "native" },
];

export function presetById(id) {
  return AD_PRESETS.find((p) => p.id === id) || null;
}

// Format + Adsterra key se poora ad code ban jaata hai (size sahi lagti hai)
export function presetCode(presetId, key = "") {
  const preset = presetById(presetId);
  if (!preset) return "";
  const k = String(key || "").trim() || KEY_PLACEHOLDER;
  if (preset.format === "native") {
    return [
      `<script async="async" data-cfasync="false" src="//YOUR_ZONE_HOST/${k}/invoke.js"></script>`,
      `<div id="container-${k}"></div>`,
    ].join("\n");
  }
  return [
    `<script type="text/javascript">`,
    `\tatOptions = {`,
    `\t\t'key' : '${k}',`,
    `\t\t'format' : 'iframe',`,
    `\t\t'height' : ${preset.height},`,
    `\t\t'width' : ${preset.width},`,
    `\t\t'params' : {}`,
    `\t};`,
    `</script>`,
    `<script type="text/javascript" src="//www.highperformanceformat.com/${k}/invoke.js"></script>`,
  ].join("\n");
}

// Code ke andar jo width/height likhi hai (atOptions etc.) — wahi asli ad size hai
export function declaredAdSize(code) {
  const text = String(code || "");
  const pick = (key) => {
    const m = new RegExp(`${key}['"]?\\s*[:=]\\s*["']?(\\d{2,4})`, "i").exec(text);
    return m ? Number(m[1]) : 0;
  };
  return { width: pick("width"), height: pick("height") };
}

// Admin panel mein dikhne wala short size label
export function formatLabel(code) {
  const text = String(code || "");
  if (/atOptions/i.test(text)) {
    const { width, height } = declaredAdSize(code);
    return width && height ? `${width}×${height} banner` : "Banner (auto size)";
  }
  if (/container-|invoke\.js/i.test(text)) return "Native / script (auto height)";
  return "Custom code (auto size)";
}

// Key paste karna baaki hai?
export function hasPlaceholderKey(code) {
  return /YOUR_KEY|YOUR_ZONE_HOST/i.test(String(code || ""));
}