import { useRef } from "react";
import { Loader2 } from "lucide-react";
import useTvPlayback from "@/components/tv/useTvPlayback";
import TvPlayerHeader from "@/components/tv/TvPlayerHeader";
import TvPlaybackNotice from "@/components/tv/TvPlaybackNotice";
import FullscreenFrame from "@/components/video/FullscreenFrame";

export default function TvPlayer({ channel, onClose }) {
  const videoRef = useRef(null);
  const { state, failure, format, index, total, retry } = useTvPlayback(channel, videoRef);
  const label = state === "loading" ? `connecting · attempt ${index + 1}/${total}`
    : state === "buffering" ? "buffering…"
    : state === "live" ? `live · ${format}`
    : state === "ready" ? `ready · press play · ${format}` : "playback unavailable";
  return (
    <div className="neon-panel overflow-hidden">
      <TvPlayerHeader channel={channel} label={label} onClose={onClose} />
      <FullscreenFrame className="aspect-video w-full bg-background">
        <video ref={videoRef} controls playsInline preload="auto" className="h-full w-full" />
        {(state === "loading" || state === "buffering") && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status" aria-label="Loading live stream">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        {state === "error" && <TvPlaybackNotice failure={failure} onRetry={retry} />}
      </FullscreenFrame>
    </div>
  );
}