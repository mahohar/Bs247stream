import { base44 } from "@/api/base44Client";

// Share links ke liye branded origin (short link isi par redirect karta hai)
export const SHARE_ORIGIN = "https://terastream.site";

export function plainShareUrl(path = "/") {
  return `${SHARE_ORIGIN}${path}`;
}

// Masked link — short domain dikhta hai, app ka domain nahi.
// Kuch bhi fail ho to plain link par fallback.
export async function maskedShareUrl(path = "/") {
  try {
    const res = await base44.functions.invoke("shareLink", { path });
    return res.data?.short_url || plainShareUrl(path);
  } catch (e) {
    return plainShareUrl(path);
  }
}