import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { embedUrl } from "@/lib/nxClient";
import FullscreenFrame from "@/components/video/FullscreenFrame";
import { PLAYER_SANDBOX } from "@/lib/playerSandbox";

export default function NxPlayer({ type, id, season, episode, title }) {
  const [loading, setLoading] = useState(true);
  const src = embedUrl({ type, id, season, episode });

  useEffect(() => {
    setLoading(true);
  }, [src]);

  return (
    <FullscreenFrame className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black">
      <div className="aspect-video w-full">
        <iframe
          key={src}
          src={src}
          title={title || "Player"}
          className="h-full w-full"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          sandbox={PLAYER_SANDBOX}
          referrerPolicy="origin"
          onLoad={() => setLoading(false)}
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
  );
}