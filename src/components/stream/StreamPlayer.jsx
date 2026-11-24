import { useEffect, useRef, useState } from "react";
import { RotateCw, Loader2, TriangleAlert, SkipForward } from "lucide-react";
import FullscreenFrame from "@/components/video/FullscreenFrame";

const SLOW_MS = 11000;

export default function StreamPlayer({ src, title, loading, onReload, nextServerName, onNextServer, onFailure }) {
  const [loaded, setLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    setLoaded(false);
    setSlow(false);
    if (loading) return;
    // Kuch players onLoad fire nahi karte — spinner hamesha video ke upar na rahe
    timer.current = setTimeout(() => {
      setSlow(true);
      setLoaded(true);
    }, SLOW_MS);
    return () => clearTimeout(timer.current);
  }, [src, loading]);

  const handleLoad = () => {
    setLoaded(true);
    setSlow(false);
    if (timer.current) clearTimeout(timer.current);
  };

  return (
    <div className="space-y-3">
      <FullscreenFrame className="rounded-2xl overflow-hidden bg-black border border-slate-800">
        {loading ? (
          <div className="aspect-video flex items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
          </div>
        ) : (
          <iframe
            src={src}
            title={`${title} player`}
            allowFullScreen
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            referrerPolicy="origin"
            onLoad={handleLoad}
            onError={onFailure}
            className="w-full aspect-video"
          />
        )}

        {!loading && !loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/60 pointer-events-none">
            <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
            <p className="text-[11px] text-slate-400">Starting the player…</p>
          </div>
        )}

        {!loading && (
          <button
            onClick={() => onReload()}
            aria-label="Reload player"
            className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-slate-950/80 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center backdrop-blur"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        )}
      </FullscreenFrame>

      {!loading && slow && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3.5 space-y-3">
          <div className="flex items-start gap-2">
            <TriangleAlert className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" />
            <div>
              <p className="text-sm font-semibold text-amber-100">This player is taking too long</p>
              <p className="text-[11px] text-amber-200/70 mt-0.5 leading-relaxed">
                Some servers stop responding or block the video. Reload once or switch servers. Embedded players may not share your playback position.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {onNextServer && (
              <button
                onClick={onNextServer}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white text-slate-900 text-xs font-semibold px-3.5 py-2 hover:bg-slate-100 transition-colors"
              >
                <SkipForward className="w-3.5 h-3.5" />
                {nextServerName ? `Try ${nextServerName}` : "Try next server"}
              </button>
            )}
            <button
              onClick={() => onReload()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 text-amber-100 text-xs font-semibold px-3.5 py-2 hover:bg-amber-400/10 transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" /> Reload
            </button>
          </div>
        </div>
      )}
    </div>
  );
}