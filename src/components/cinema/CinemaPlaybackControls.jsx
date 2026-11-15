import { ArrowUpRight, RefreshCw, SkipForward, TriangleAlert } from "lucide-react";

export default function CinemaPlaybackControls({ source, next, slow, onNext, onReload }) {
  return (
    <div className="mt-3 space-y-2">
      {slow && <p role="status" className="flex items-start gap-2 rounded-xl border border-border bg-secondary p-3 text-xs leading-relaxed text-muted-foreground">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        Playback has not been confirmed. If the video is blank or unavailable, try another source or open the provider directly. If it is playing, you can ignore this notice.
      </p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onReload} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Reload player
        </button>
        {next && <button type="button" onClick={onNext} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground">
          <SkipForward className="h-3.5 w-3.5" /> Try {next.n}
        </button>}
        {source && <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-semibold text-primary">
          <ArrowUpRight className="h-3.5 w-3.5" /> Open provider
        </a>}
      </div>
    </div>
  );
}