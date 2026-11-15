const connected = new Set();

// Open connections only. Never prefetch sponsor pages or create hidden ad views.
export function warmAdConnections(urls = []) {
  if (typeof document === "undefined") return;
  for (const value of urls) {
    if (!value || connected.size >= 6) continue;
    let origin;
    try {
      const url = new URL(value, window.location.href);
      if (url.protocol !== "https:" || url.origin === window.location.origin) continue;
      origin = url.origin;
    } catch { continue; }
    if (connected.has(origin)) continue;
    connected.add(origin);
    for (const rel of ["preconnect", "dns-prefetch"]) {
      const link = document.createElement("link");
      link.rel = rel;
      link.href = origin;
      document.head.appendChild(link);
    }
  }
}