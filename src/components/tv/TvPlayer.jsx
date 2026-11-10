import { useEffect, useRef, useState } from "react";
import { X, Loader2, Copy, Check, ExternalLink, Radio } from "lucide-react";

// HLS live player — hls.js CDN se (index.html) load hota hai
export default function TvPlayer({ channel, onClose }) {
  const videoRef = useRef(null);
  const [state, setState] = useState("loading");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!channel?.url || !videoRef.current) return undefined;
    const video = videoRef.current;
    let hls = null;
    setState("loading");

    const canNative = video.canPlayType("application/vnd.apple.mpegurl");
    const Hls = window.Hls;

    if (Hls && Hls.isSupported()) {
      hls = new Hls({ maxBufferLength: 20, enableWorker: true });
      hls.loadSource(channel.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setState("ready");
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data?.fatal) setState("error");
      });
    } else if (canNative) {
      video.src = channel.url;
      video.play().then(() => setState("ready")).catch(() => setState("ready"));
    } else {
      setState("unsupported");
    }

    return () => {
      if (hls) hls.destroy();
      video.removeAttribute("src");
    };
  }, [channel?.url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(channel.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  if (!channel) return null;

  return (
    <div className="neon-panel overflow-hidden">
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-3 py-2.5 sm:px-4">
        <Radio className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{channel.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {channel.group || "Live TV"} · {state === "loading" ? "connecting…" : state === "ready" ? "live" : "stream issue"}
          </p>
        </div>
        <button
          type="button"
          onClick={copy}
          className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-foreground/70 transition-colors hover:text-primary"
          aria-label="Copy stream link"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
        <a
          href={channel.url}
          target="_blank"
          rel="noreferrer"
          className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-foreground/70 transition-colors hover:text-primary"
          aria-label="Open stream in a new tab"
        >
          <ExternalLink className="h-4 w-4" />
        </a>
        <button
          type="button"
          onClick={onClose}
          className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] text-foreground/70 transition-colors hover:text-destructive"
          aria-label="Close player"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="relative aspect-video w-full bg-black">
        <video ref={videoRef} controls playsInline className="h-full w-full" poster="" />
        {state === "loading" && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        {(state === "error" || state === "unsupported") && (
          <div className="absolute inset-0 grid place-items-center bg-black/80 px-6 text-center">
            <div>
              <p className="text-sm font-semibold">This channel is not opening in the browser</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                The stream host blocked browser playback. Copy the stream link and open it in VLC, or try
                another channel.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}