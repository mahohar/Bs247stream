// Minimal service worker — app installable banata hai (Android/iOS home screen)
// Koi caching nahi: har request network se jaati hai, isliye app update turant dikhta hai.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request));
});
