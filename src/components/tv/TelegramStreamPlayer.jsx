import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ChevronRight, Download, Loader2, PictureInPicture2, Radio } from "lucide-react";
import { base44 } from "@/api/base44Client";
import FullscreenFrame from "@/components/video/FullscreenFrame";
import { positionEvents } from "@/lib/playbackMemory";

function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (!n) return "";
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(0)} MB`;
  return `${Math.round(n / 1024)} KB`;
}

function formatTime(seconds) {
  const total = Math.round(Number(seconds) || 0);
  if (!total) return "";
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

export default function TelegramStreamPlayer({ item, next, onNext }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [duration, setDuration] = useState(0);
  const [status, setStatus] = useState("");
  const videoRef = useRef(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setData(null);
    setReady(false);
    base44.functions
      .invoke("telegramTv", { action: "play", file_index_id: item.id })
      .then((res) => {
        if (!alive) return;
        const d = res.data || {};
        if (d.error) setError(d.message || "This file could not be prepared for streaming.");
        else setData(d);
      })
      .catch((e) => {
        if (alive) setError(e?.response?.data?.message || "The Telegram streaming service did not respond. It must be running and able to read the source channel.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [item.id]);

  const size = formatSize(data?.size || item.size);

  return (
    <div className="neon-panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
            <Radio className="h-3 w-3 text-primary" /> Telegram · {data?.channel || item.channel || "channel"}
            {data?.quality && <span className="text-primary/80">· {data.quality}</span>}
            {size && <span className="text-muted-foreground/60">· {size}</span>}
            {!!duration && <span className="text-muted-foreground/60">· {formatTime(duration)}</span>}
          </p>
          <h2 className="mt-1 truncate text-sm font-semibold sm:text-base">{data?.file_name || item.file_name}</h2>
        </div>
        {data && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => videoRef.current?.requestPictureInPicture?.().catch(() => {})}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-foreground/70 transition-colors hover:border-primary/40 hover:text-primary"
              aria-label="Picture in picture"
              title="Picture in picture"
            >
              <PictureInPicture2 className="h-3.5 w-3.5" />
            </button>
            {data.download_url && (
              <a
                href={data.download_url}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Download className="h-3.5 w-3.5" /> Download
              </a>
            )}
          </div>
        )}
      </div>

      <FullscreenFrame className="aspect-video w-full bg-black">
        {data && (
          <video
            ref={videoRef}
            src={data.stream_url}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full"
            {...positionEvents(`tg:${item.id}`)}
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
            onWaiting={() => setStatus("Buffering…")}
            onPlaying={() => setStatus("Playing smoothly")}
            onPause={() => setStatus("Paused")}
            onCanPlay={() => setReady(true)}
            onError={(event) => {
              setReady(true);
              setError(
                event.currentTarget.error?.code === 4
                  ? "This browser cannot play this file format. Use Download and open it in a compatible player."
                  : "The stream stopped. The Telegram streaming service must be running and able to read the source channel."
              );
            }}
          />
        )}
        {(loading || (data && !ready)) && !error && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center" role="status" aria-label="Buffering video">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
      </FullscreenFrame>

      {data && !error && (
        <p className="flex items-center justify-between gap-2 px-4 pt-2 text-[11px] text-muted-foreground">
          <span>{status || "Ready to play"}</span>
          {!!duration && <span>Total {formatTime(duration)}</span>}
        </p>
      )}

      {error && (
        <p role="alert" className="flex items-start gap-2 px-4 py-3 text-xs leading-relaxed text-rose-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      {next && onNext && (
        <button
          type="button"
          onClick={onNext}
          className="flex w-full items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
        >
          <span className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Up next</span>
            <span className="mt-0.5 block truncate text-xs font-semibold text-foreground/85">{next.file_name}</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
        </button>
      )}
    </div>
  );
}