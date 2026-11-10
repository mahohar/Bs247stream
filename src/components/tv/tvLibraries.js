const pending = new Map();
const libraries = {
  hls: { global: "Hls", url: "https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.min.js" },
  mpegts: { global: "mpegts", url: "https://cdn.jsdelivr.net/npm/mpegts.js@1.8.0/dist/mpegts.min.js" },
};

export default function loadTvLibrary(name) {
  const library = libraries[name];
  if (window[library.global]) return Promise.resolve(window[library.global]);
  if (pending.has(name)) return pending.get(name);
  const promise = new Promise((resolve, reject) => {
    const existing = [...document.scripts].find((script) => script.src.includes(`${name === "hls" ? "hls.js" : "mpegts.js"}@`));
    const script = existing || document.createElement("script");
    const cleanup = () => {
      clearTimeout(timer);
      script.removeEventListener("load", loaded);
      script.removeEventListener("error", failed);
    };
    const failed = () => {
      cleanup();
      if (!existing) script.remove();
      reject(new Error("The playback library could not load. Check your connection and retry."));
    };
    const loaded = () => {
      if (!window[library.global]) return failed();
      cleanup();
      resolve(window[library.global]);
    };
    const timer = window.setTimeout(failed, 15000);
    script.addEventListener("load", loaded, { once: true });
    script.addEventListener("error", failed, { once: true });
    if (!existing) {
      script.src = library.url;
      script.async = true;
      document.head.appendChild(script);
    }
  });
  pending.set(name, promise);
  promise.catch(() => pending.delete(name));
  return promise;
}