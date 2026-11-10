// Referral/share links ko masked short link me badalta hai —
// user ko app ka asli domain nahi dikhta, sirf neutral short domain dikhta hai.
// Sirf app ke apne pages ke liye kaam karta hai (koi bahar ka URL shorten nahi hota).

const APP_ORIGIN = "https://terastream.site";

async function shorten(target: string): Promise<string> {
  const endpoints = [
    `https://is.gd/create.php?format=simple&url=${encodeURIComponent(target)}`,
    `https://tinyurl.com/api-create.php?url=${encodeURIComponent(target)}`,
  ];
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, { signal: AbortSignal.timeout(8000) });
      const text = (await res.text()).trim();
      if (res.ok && /^https?:\/\/\S+$/i.test(text)) return text;
    } catch (e) {
      // agla provider try karo
    }
  }
  return "";
}

export default async function (req: Request): Promise<Response> {
  try {
    const body = await req.json().catch(() => ({}));
    const path = String(body.path || "").trim();
    if (!path.startsWith("/") || path.startsWith("//") || path.length > 300) {
      return Response.json({ error: "invalid_path" }, { status: 400 });
    }

    const long_url = `${APP_ORIGIN}${path}`;
    const short_url = await shorten(long_url);
    return Response.json({ ok: true, long_url, short_url: short_url || long_url });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}