import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import FullscreenFrame from "@/components/video/FullscreenFrame";
import startTvEngine from "@/components/tv/tvEngines";

export default function CineVideo({ source, title }) {
  const ref = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const video = ref.current;
    let cancelled = false;
    let cleanup = () => {};
    setLoading(true); setError("");
    startTvEngine(video, source, { cancelled: () => cancelled, fail: message => { setLoading(false); setError(message); }, play: () => {} })
      .then(dispose => { if (cancelled) dispose(); else cleanup = dispose; })
      .catch(e => { if (!cancelled) { setLoading(false); setError(e.message); } });
    return () => { cancelled = true; cleanup(); video.pause(); video.removeAttribute("src"); video.load(); };
  }, [source.url, source.format]);
  return (
    <div>
      <FullscreenFrame className="overflow-hidden rounded-xl border border-border bg-background">
        <video ref={ref} controls playsInline preload="metadata" aria-label={title} className="aspect-video w-full object-contain" onLoadedData={() => setLoading(false)} onError={() => { setLoading(false); setError("This file or its codec cannot play in this browser. Download the original file or choose another quality or host."); }} />
        {loading && !error && <div className="pointer-events-none absolute inset-0 grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
      </FullscreenFrame>
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
    </div>
  );
}