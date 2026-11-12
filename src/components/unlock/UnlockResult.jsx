import { useState } from "react";
import { Link } from "react-router-dom";
import { Play, Send, Download, CheckCircle2, Copy, X, Film, RefreshCw } from "lucide-react";
import FullscreenFrame from "@/components/video/FullscreenFrame";
import { PLAYER_SANDBOX } from "@/lib/playerSandbox";

export default function UnlockResult({ data, token, onRefresh }) {
  const [showPlayer, setShowPlayer] = useState(false);
  const [showDirect, setShowDirect] = useState(false);
  const [copied, setCopied] = useState(false);

  const botLink = data.bot_username && token
    ? `https://t.me/${data.bot_username}?start=getfile_${token}`
    : null;

  const isMovie = data.target_type === "movie";
  const isDownload = data.target_type === "download";

  // Site ke andar ka watch link — pass token ke saath kholo taaki player khul jaye
  const internalWatch = (() => {
    if (!data.download_url) return "";
    try {
      const u = new URL(data.download_url);
      if (u.origin !== window.location.origin) return "";
      u.searchParams.set("pass", token || "");
      return u.pathname + u.search + u.hash;
    } catch (e) {
      return "";
    }
  })();

  const copyLink = async () => {
    if (!botLink) return;
    try {
      await navigator.clipboard.writeText(botLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setCopied(false);
    }
  };

  const secondary =
    "flex items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground";
  const primary =
    "flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.01]";

  return (
    <div className="neon-panel space-y-4 p-5 sm:p-6">
      <div className="flex items-center justify-center gap-2 text-emerald-300">
        <CheckCircle2 className="h-5 w-5" />
        <span className="text-sm font-semibold">Both stages complete — unlocked</span>
      </div>

      {isDownload ? (
        <div className="space-y-2.5">
          {data.download_url ? (
            internalWatch ? (
              <Link to={internalWatch} className={primary}>
                <Play className="h-4 w-4" /> Continue to video
              </Link>
            ) : (
              <a
                href={data.download_url}
                target="_blank"
                rel="noopener noreferrer"
                className={primary}
              >
                <Download className="h-4 w-4" /> Open download link
              </a>
            )
          ) : (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-center">
              <p className="text-sm text-foreground/90">Your download link is still loading.</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Tap reload — the file host link opens right after.
              </p>
              {onRefresh && (
                <button type="button" onClick={onRefresh} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground">
                  <RefreshCw className="h-3.5 w-3.5" /> Reload link
                </button>
              )}
            </div>
          )}
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            The link opens on the third-party host that stores the file. This unlock stays valid for this session.
          </p>
        </div>
      ) : isMovie ? (
        <div className="space-y-2.5">
          {data.direct_play && data.direct_play_url && (
            showDirect ? (
              <div className="space-y-2.5">
                <FullscreenFrame className="w-full overflow-hidden rounded-xl border border-white/10 bg-black">
                  <iframe
                    src={data.direct_play_url}
                    title="Direct player"
                    className="aspect-video w-full"
                    allowFullScreen
                    frameBorder="0"
                    sandbox={PLAYER_SANDBOX}
                    allow="autoplay; fullscreen; encrypted-media"
                  />
                </FullscreenFrame>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setShowDirect(false)} className={secondary}>
                    <X className="h-3.5 w-3.5" /> Close player
                  </button>
                  <a
                    href={data.direct_play_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.08] py-2.5 text-xs font-medium text-foreground transition-colors hover:bg-white/[0.12]"
                  >
                    <Play className="h-3.5 w-3.5" /> Open direct URL
                  </a>
                </div>
              </div>
            ) : (
              <button onClick={() => setShowDirect(true)} className={primary}>
                <Play className="h-4 w-4" /> Direct Play — open player
              </button>
            )
          )}

          {data.stream_path ? (
            <Link
              to={`${data.stream_path}${data.stream_path.includes("?") ? "&" : "?"}pass=${token || ""}`}
              className={
                data.direct_play
                  ? "flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40"
                  : primary
              }
            >
              <Film className="h-4 w-4" /> Open movie player
            </Link>
          ) : !data.direct_play_url ? (
            <p className="text-center text-sm text-muted-foreground">Movie link is not available — please try again from the bot.</p>
          ) : null}
        </div>
      ) : showPlayer && data.play_url ? (
        <div className="space-y-2.5">
          <FullscreenFrame className="w-full overflow-hidden rounded-xl border border-white/10 bg-black">
            {data.play_mode === "stream" || data.play_mode === "filebot" ? (
              <video src={data.play_url} controls controlsList="nodownload" playsInline className="aspect-video w-full bg-black" />
            ) : (
              <iframe
                src={data.play_url}
                title="Player"
                className="aspect-video w-full"
                allowFullScreen
                frameBorder="0"
                sandbox={PLAYER_SANDBOX}
              />
            )}
          </FullscreenFrame>
          <button onClick={() => setShowPlayer(false)} className="flex w-full items-center justify-center gap-1.5 py-1 text-xs text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" /> Close player
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.is_video && data.play_url && (
            <button
              onClick={() => setShowPlayer(true)}
              className="flex w-full items-center gap-3 rounded-xl border border-white/10 px-4 py-3.5 text-left transition-colors hover:border-primary/40"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground">
                <Play className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">Play here</span>
                <span className="block text-[11px] text-muted-foreground">Watch in the site player</span>
              </span>
            </button>
          )}

          {data.is_video && data.watch_path && (
            <Link to={data.watch_path} className={secondary}>
              <Film className="h-3.5 w-3.5" /> Open full player
              <span className="text-[10px] text-muted-foreground/70">direct media stream</span>
            </Link>
          )}

          {data.is_video && !data.play_url && (
            <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[11px] leading-relaxed text-amber-200">
              Playback is not connected yet — the filebot service has no stream API or the bot is not in the source
              channel. You can still get the file on Telegram.
            </p>
          )}

          {botLink ? (
            <>
              <a
                href={botLink}
                className="flex w-full items-center gap-3 rounded-xl border border-white/10 px-4 py-3.5 transition-colors hover:border-primary/40"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-primary">
                  <Send className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">Send on Telegram</span>
                  <span className="block text-[11px] text-muted-foreground">Receive the file in the bot chat</span>
                </span>
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={copyLink} className={secondary}>
                  <Copy className="h-3.5 w-3.5" /> {copied ? "Copied" : "Copy link"}
                </button>
                <a
                  href={botLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-primary to-accent py-2.5 text-xs font-semibold text-primary-foreground"
                >
                  <Download className="h-3.5 w-3.5" /> Get File
                </a>
              </div>
            </>
          ) : (
            <p className="text-center text-sm text-muted-foreground">The bot username is not set — ask the admin to finish the setup.</p>
          )}
        </div>
      )}
    </div>
  );
}