import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, SkipForward, TriangleAlert } from "lucide-react";
import { embedUrl } from "@/lib/nxClient";
import { ALL_SERVERS, buildServerUrl } from "@/lib/streamServers";
import FullscreenFrame from "@/components/video/FullscreenFrame";
import ServerChips from "@/components/video/ServerChips";

const SLOW_MS = 14000;

// Plex aur Castle ka player — pehla source Nx hub, phir saare embed providers.
// Isse koi title "video nahi chali" par atakta nahi.
export default function NxPlayer({ type, id, season, episode, title }) {
  const kind = type === "tv" ? "tv" : "movie";
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);

  const sources = useMemo(
    () => [
      { n: "Nx Hub", url: embedUrl({ type: kind, id, season, episode }) },
      ...ALL_SERVERS.map((server) => ({
        n: server.n,
        url: buildServerUrl(server, kind, id, season, episode),
      })),
    ],
    [kind, id, season, episode]
  );

  const src = sources[active]?.url;

  const warnTimer = useRef(null);

  useEffect(() => {
    setLoading(true);
    setSlow(false);
    const started = setTimeout(() => setLoading(false), 9000);
    warnTimer.current = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(started);
      clearTimeout(warnTimer.current);
    };
  }, [src]);

  const handleLoad = () => {
    setLoading(false);
    clearTimeout(warnTimer.current);
    setSlow(false);
  };

  const pick = (index) => {
    clearTimeout(warnTimer.current);
    setActive(index);
    setSlow(false);
  };

  const nextServer = () => pick((active + 1) % sources.length);

  return (
    <div className="space-y-3">
      <FullscreenFrame className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black">
        <div className="aspect-video w-full">
          <iframe
            key={src}
            src={src}
            title={title || "Player"}
            className="h-full w-full"
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="origin"
            onLoad={handleLoad}
            onError={() => { if(active + 1 < sources.length) pick(active + 1); else { setLoading(false); setSlow(true); } }}
          />
        </div>
        {loading && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/70">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Starting player…
            </span>
          </div>
        )}
      </FullscreenFrame>

      {slow && (
        <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-200">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            This source is taking too long. Try another server for the same title. Embedded players may not share your playback position.
          </p>
          <button
            type="button"
            onClick={nextServer}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-900 transition-colors hover:bg-slate-100"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Try {sources[(active + 1) % sources.length]?.n}
          </button>
        </div>
      )}

      <ServerChips sources={sources} active={active} onPick={pick} loading={loading} />
    </div>
  );
}