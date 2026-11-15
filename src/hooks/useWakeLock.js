import { useEffect } from "react";

// Video chalte waqt mobile ki screen band na ho (Screen Wake Lock API).
// Tab dobara saamne aane par lock phir se le liya jata hai.
export default function useWakeLock(active = true) {
  useEffect(() => {
    if (!active) return undefined;
    if (typeof navigator === "undefined" || !navigator.wakeLock?.request) return undefined;

    let lock = null;
    let cancelled = false;

    const acquire = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        lock.addEventListener?.("release", () => {
          lock = null;
        });
      } catch (e) {
        /* battery saver ya browser permission — kuch nahi karte */
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible" && !lock) acquire();
    };

    acquire();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      try {
        lock?.release?.();
      } catch (e) {
        /* already released */
      }
      lock = null;
    };
  }, [active]);
}