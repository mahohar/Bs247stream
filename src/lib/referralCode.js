// Referral code ko signup ke beech safe rakhne ke liye ek hi storage key.
export const REF_KEY = "telefilter_ref";

export function normalizeRefCode(value) {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
}

export function saveRefCode(value) {
  const code = normalizeRefCode(value);
  if (!code) return "";
  try {
    localStorage.setItem(REF_KEY, code);
  } catch (e) {}
  return code;
}

export function readRefCode() {
  try {
    return localStorage.getItem(REF_KEY) || "";
  } catch (e) {
    return "";
  }
}

export function clearRefCode() {
  try {
    localStorage.removeItem(REF_KEY);
  } catch (e) {}
}