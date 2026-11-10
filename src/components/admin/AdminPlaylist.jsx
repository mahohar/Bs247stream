import { useEffect, useState } from "react";
import { ListVideo, Copy, Check, ExternalLink, AlertTriangle } from "lucide-react";
import { base44 } from "@/api/base44Client";

// Library ko M3U playlist ki tarah VLC / TiviMate / IPTV players me chalane ka card
const APP_BASE = "https://telefilter.base44.app";

export default function AdminPlaylist() {
  const [settings, setSettings] = useState(null);
  const [bridge, setBridge] = useState(null);
  const [total, setTotal] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    base44.entities.BotSettings.filter({ singleton: true }, { limit: 1 })
      .then((page) => setSettings((page.items || [])[0] || null))
      .catch(() => setSettings(null));
    base44.entities.BridgeConfig.filter({ singleton: true }, { limit: 1 })
      .then((page) => setBridge((page.items || [])[0] || null))
      .catch(() => setBridge(null));
    base44.entities.FileIndex.count().then(setTotal).catch(() => {});
  }, []);

  const key = (settings?.import_key || "").trim();
  const playlistUrl = key ? `${APP_BASE}/functions/vodPlaylist?key=${encodeURIComponent(key)}` : "";
  const bridgeOk = ["ok", "healthy", "online"].includes(String(bridge?.filebot_status || bridge?.last_status || "").toLowerCase());

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(playlistUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="neon-card p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10">
          <ListVideo className="h-5 w-5 text-primary" />
        </span>
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold">VOD playlist (M3U)</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Your indexed videos as a playlist link you can open in VLC, TiviMate or any IPTV player.
            {total ? ` ${total} files in the index, newest 300 videos are included.` : " Import files to fill the playlist."}
          </p>
        </div>
      </div>

      {key ? (
        <>
          <div className="mt-4 rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">
            <p className="break-all font-mono text-[11px] leading-relaxed text-foreground/80">{playlistUrl}</p>
          </div>
          {!bridgeOk && (
            <p className="mt-3 inline-flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-[11px] leading-relaxed text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              The playlist link itself works, but files above 20 MB are delivered by the streaming bridge and it
              is not online ({bridge?.filebot_error || bridge?.last_error || "no healthy status"}). Run the
              bridge service to make big files playable.
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy playlist link"}
            </button>
            <a
              href={playlistUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Test link
            </a>
          </div>
        </>
      ) : (
        <p className="mt-4 inline-flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Set an Import key in Setup first — the playlist link uses it so only you can open it.
        </p>
      )}
    </section>
  );
}