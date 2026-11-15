import { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { cinemaSources } from "@/lib/cinemaServers";
import FullscreenFrame from "@/components/video/FullscreenFrame";
import ServerChips from "@/components/video/ServerChips";
import CinemaPlaybackControls from "@/components/cinema/CinemaPlaybackControls";
import useCinemaPlayback from "@/components/cinema/useCinemaPlayback";

export default function CinemaPlayer({ type, id, season, episode, title }) {
  const sources = useMemo(() => cinemaSources(type, id, season, episode), [type, id, season, episode]);
  const player = useCinemaPlayback(sources);
  return (
    <div>
      <FullscreenFrame className="overflow-hidden rounded-2xl border border-border bg-background">
        <div className="aspect-video w-full">
          <iframe key={player.key} ref={player.frame} src={player.source?.url} title={title}
            className="h-full w-full" allow="encrypted-media; autoplay *; fullscreen *; picture-in-picture *"
            allowFullScreen referrerPolicy="origin"
            sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-popups allow-popups-to-escape-sandbox"
            onLoad={player.loaded} onError={player.failed} />
        </div>
        {player.loading && <div className="pointer-events-none absolute inset-0 grid place-items-center bg-background/80">
          <span role="status" className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Opening {player.source?.n}…
          </span>
        </div>}
      </FullscreenFrame>
      <div className="mt-3"><ServerChips sources={sources} active={player.active} onPick={player.pick} loading={player.loading} /></div>
      <CinemaPlaybackControls source={player.source} next={sources[(player.active + 1) % sources.length]}
        slow={player.slow} onNext={player.next} onReload={player.reload} />
    </div>
  );
}