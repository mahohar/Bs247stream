import { useEffect, useRef } from "react";
import { isHls } from "@/lib/plexClient";

// HLS (.m3u8) ke liye hls.js chahiye — index.html se window.Hls aata hai.
// Safari me native HLS chalta hai, to wahan direct video use hota hai.
export default function HlsVideo({ src, poster, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;
    const hls = isHls(src);

    if (!hls) {
      el.src = src;
      return;
    }

    if (el.canPlayType("application/vnd.apple.mpegurl")) {
      el.src = src;
      return;
    }

    const Hls = window.Hls;
    if (!Hls || !Hls.isSupported()) {
      el.src = src;
      return;
    }

    const player = new Hls({ enableWorker: true, lowLatencyMode: true });
    player.loadSource(src);
    player.attachMedia(el);
    return () => player.destroy();
  }, [src]);

  return (
    <video
      ref={ref}
      poster={poster}
      controls
      playsInline
      preload="metadata"
      className={`aspect-video w-full bg-black ${className}`}
    >
      <track kind="captions" />
    </video>
  );
}