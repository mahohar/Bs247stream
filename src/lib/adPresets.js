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
export function presetCode(presetId, key = "", scriptUrl = "") {
  const preset = presetById(presetId);
  if (!preset) return "";
  const k = String(key || "").trim().replace(/[^a-zA-Z0-9_-]/g, "") || KEY_PLACEHOLDER;
  const src = /^https:\/\//i.test(scriptUrl) ? scriptUrl.replace(/["<>]/g, "") : "YOUR_SCRIPT_URL";
  if (preset.format === "native") {
    return `<script async="async" data-cfasync="false" src="${src}"></script>\n<div id="container-${k}"></div>`;
  }
  return `<script>\natOptions = { 'key': '${k}', 'format': 'iframe', 'height': ${preset.height}, 'width': ${preset.width}, 'params': {} };\n</script>\n<script src="${src}"></script>`;
}

export function declaredAdSize(code) {
  const text = String(code || "");
  const pick = (key) => {
    const value = new RegExp(`\\b${key}['"]?\\s*[:=]\\s*["']?(\\d{1,4})(?![\\d%])`, "i").exec(text);
    return value ? Number(value[1]) : 0;
  };
  return { width: pick("width"), height: pick("height") };
}

export function adCodeDetails(code) {
  const text = String(code || "");
  const rawUrl = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i.exec(text)?.[1] || "";
  const scriptUrl = rawUrl.startsWith("//") ? `https:${rawUrl}` : rawUrl.replace(/^http:/i, "https:");
  const key = /\bkey['"]?\s*:\s*['"]([\w-]+)['"]/i.exec(text)?.[1] || /id=["']container-([\w-]+)/i.exec(text)?.[1] || "";
  return { key, scriptUrl };
}

export function formatLabel(code) {
  const { width, height } = declaredAdSize(code);
  if (width && height) return `${width}×${height} banner`;
  if (/container-/i.test(String(code || ""))) return "Native banner (responsive height)";
  return "Custom code (auto size)";
}

export function hasPlaceholderKey(code) {
  return /YOUR_KEY|YOUR_ZONE_HOST|YOUR_SCRIPT_URL/i.test(String(code || ""));
}

export function adCodeIssue(code) {
  const text = String(code || "").trim();
  if (!text) return "Paste the complete ad code from your provider.";
  if (hasPlaceholderKey(text)) return "Replace the placeholder key and script URL with the values from your provider.";
  if (/atOptions/i.test(text)) {
    const { width, height } = declaredAdSize(text);
    if (!width || !height) return "This banner needs both width and height from its original ad code.";
    if (!adCodeDetails(text).scriptUrl) return "The banner is missing its provider script. Paste the complete original code.";
  }
  const source = adCodeDetails(text).scriptUrl;
  if (source && !/^https:\/\/[^\s<>"']+$/i.test(source)) return "Use the provider's complete HTTPS script URL.";
  return "";
}