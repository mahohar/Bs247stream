import { useCallback, useEffect, useState } from "react";

const currentElement = () =>
  document.fullscreenElement || document.webkitFullscreenElement || null;

async function lockOrientation(mode) {
  try {
    if (!screen.orientation?.lock) return false;
    await screen.orientation.lock(mode);
    return true;
  } catch {
    return false;
  }
}

function unlockOrientation() {
  try {
    screen.orientation?.unlock?.();
  } catch {
    /* unsupported */
  }
}

// Fullscreen + landscape lock. iOS par element fullscreen nahi hota,
// isliye native video fullscreen (webkitEnterFullscreen) fallback.
export async function openFullscreen(container) {
  if (!container) return false;
  if (container.requestFullscreen) {
    try {
      await container.requestFullscreen({ navigationUI: "hide" });
      return await lockOrientation("landscape");
    } catch {
      /* fall through */
    }
  } else if (container.webkitRequestFullscreen) {
    container.webkitRequestFullscreen();
    return await lockOrientation("landscape");
  }
  const video = container.querySelector?.("video");
  if (video?.webkitEnterFullscreen) {
    video.webkitEnterFullscreen();
    return true;
  }
  return false;
}

export function closeFullscreen() {
  unlockOrientation();
  if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
  else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
}

export function useVideoFullscreen(containerRef) {
  const [full, setFull] = useState(false);
  const [landscape, setLandscape] = useState(false);

  useEffect(() => {
    const onChange = () => {
      const active = Boolean(currentElement());
      setFull(active);
      if (!active) {
        setLandscape(false);
        unlockOrientation();
      }
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      unlockOrientation();
    };
  }, []);

  const toggle = useCallback(async () => {
    if (currentElement()) {
      closeFullscreen();
      return;
    }
    const locked = await openFullscreen(containerRef.current);
    setLandscape(locked);
  }, [containerRef]);

  const rotate = useCallback(async () => {
    if (!currentElement()) {
      const locked = await openFullscreen(containerRef.current);
      setLandscape(locked);
      return;
    }
    const locked = await lockOrientation(landscape ? "portrait" : "landscape");
    if (locked) setLandscape((value) => !value);
  }, [containerRef, landscape]);

  return { full, landscape, toggle, rotate };
}