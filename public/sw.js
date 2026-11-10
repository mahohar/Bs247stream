// Minimal service worker — app installable banata hai (Android/iOS home screen).
// App pages network se hi aate hain (update turant dikhe), sirf offline screen cache hota hai
// taaki offline par browser/app ka URL + error page na dikhe.
const CACHE = "bs247-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  event.respondWith(
    fetch(request).catch(async (error) => {
      if (request.mode === "navigate") {
        const cached = await caches.match(OFFLINE_URL);
        if (cached) return cached;
      }
      throw error;
    })
  );
});
