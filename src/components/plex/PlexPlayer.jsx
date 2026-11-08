import { useEffect, useState } from "react";
import { Loader2, TriangleAlert, Download } from "lucide-react";
import { formatSize } from "@/lib/plexClient";

export default function PlexPlayer({ streams, best, poster, title, loading }) {
  const [picked, setPicked] = useState(0);

  useEffect(() => {
    setPicked(0);
  }, [best]);

  const current = streams?.[picked] || null;
  const src = current?.url || best || "";

  if (loading) {
    return (
      <div className="relative grid aspect-video place-items-center rounded-2xl border border-white/10 bg-black">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  if (!src) {
    return (
      <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-6 text-center">
        <TriangleAlert className="h-5 w-5 text-amber-300" />
        <p className="text-sm font-semibold text-amber-100">This title has no playable link right now</p>
        <p className="text-[11px] text-amber-200/70">Try another title, or open an episode from the list below.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
        <video
          key={src}
          src={src}
          poster={poster}
          controls
          playsInline
          preload="metadata"
          className="aspect-video w-full bg-black"
        >
          <track kind="captions" />
        </video>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(streams || []).map((s, index) => (
            <button
              key={`${s.quality}-${index}`}
              onClick={() => setPicked(index)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                index === picked
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.quality}
              {s.codec ? <span className="opacity-60"> · {s.codec}</span> : null}
            </button>
          ))}
        </div>
        {current?.direct && (
          <a
            href={current.direct}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-muted-foreground hover:border-primary/40 hover:text-primary"
          >
            <Download className="h-3.5 w-3.5" /> Direct link
            {current.size ? ` · ${formatSize(current.size)}` : ""}
          </a>
        )}
      </div>

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Streaming <b className="text-foreground/80">{title}</b>. Video comes from a third-party CDN through the
        Plex gateway — this app does not host or store any file.
      </p>
    </div>
  );
}