import { useEffect, useMemo, useRef, useState } from "react";
import { X, Loader2, Copy, Check, ExternalLink, Radio } from "lucide-react";

// HLS live player — channel ke saare public mirrors ek ke baad ek try karta hai,
// har source apne signed proxy se (CORS + https fix). Sab fail ho tab hi error.
function buildSources(channel) {
  if (!channel) return [];
  const list = [channel.proxyUrl, ...(channel.mirrors || []).map((m) => m.proxyUrl), channel.url];
  return [...new Set(list.filter(Boolean))];
}

export default function TvPlayer({ channel, onClose }) {
  const videoRef = useRef(null);
  const [state, setState] = useState("loading");
  const [idx, setIdx] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState(false);

  const sources = useMemo(() => buildSources(channel), [channel]);
  const src = sources[idx];

  useEffect(() => {
    setIdx(0);
    setNonce((n) => n + 1);
  }, [channel?.url]);

  useEffect(() => {
    if (!src || !videoRef.current) return undefined;
    const video = videoRef.current;
    let hls = null;
    let cancelled = false;
    setState("loading");

    const canNative = video.canPlayType("application/vnd.apple.mpegurl");
    const Hls = window.Hls;
    const next = () => {
      if (cancelled) return;
      if (idx + 1 < sources.length) setIdx(idx + 1);
      else setState("error");
    };

    if (Hls && Hls.isSupported()) {
      hls = new Hls({
        maxBufferLength: 20,
        enableWorker: true,
        lowLatencyMode: false,
        manifestLoadingTimeOut: 12000,
        manifestLoadingMaxRetry: 1,
        levelLoadingMaxRetry: 1,
        fragLoadingMaxRetry: 2,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (cancelled) return;
        setState("ready");
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (cancelled || !data?.fatal) return;
        next();
      });
    } else if (canNative) {
      video.src = src;
      video
        .play()
        .then(() => !cancelled && setState("ready"))
        .catch(() => !cancelled && setState("ready"));
    } else {
      setState("unsupported");
    }

    return () => {
      cancelled = true;
      if (hls) hls.destroy();
      video.removeAttribute("src");
      video.load?.();
    };
  }, [src, idx, nonce, sources.length]);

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

  const label =
    state === "loading"
      ? sources.length > 1
        ? `connecting · source ${idx + 1}/${sources.length}`
        : "connecting…"
      : state === "ready"
        ? "live"
        : "sources offline";

  return (
    <div className="neon-panel overflow-hidden">
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-3 py-2.5 sm:px-4">
        <Radio className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{channel.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {channel.group || "Live TV"} · {label}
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
        <video ref={videoRef} controls playsInline className="h-full w-full" />
        {state === "loading" && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )}
        {(state === "error" || state === "unsupported") && (
          <div className="absolute inset-0 grid place-items-center bg-black/85 px-6 text-center">
            <div>
              <p className="text-sm font-semibold">Every public source for this channel is offline</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                We tried {sources.length} {sources.length === 1 ? "link" : "links"} from the broadcaster
                through our secure proxy and directly. This channel is currently down for everyone — pick
                another channel, or copy the stream link for VLC.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIdx(0);
                  setNonce((n) => n + 1);
                }}
                className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-[11px] font-semibold text-foreground"
              >
                Retry
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}