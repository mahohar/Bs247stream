import { useState } from "react";
import { Link } from "react-router-dom";
import { Play, Send, Download, CheckCircle2, Copy, X, Film } from "lucide-react";

export default function UnlockResult({ data, token }) {
  const [showPlayer, setShowPlayer] = useState(false);
  const [showDirect, setShowDirect] = useState(false);
  const [copied, setCopied] = useState(false);

  const botLink = data.bot_username && token
    ? `https://t.me/${data.bot_username}?start=getfile_${token}`
    : null;

  const isMovie = data.target_type === "movie";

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

  return (
    <div className="rounded-2xl border border-stone-300 bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-center gap-2 text-emerald-700">
        <CheckCircle2 className="w-5 h-5" />
        <span className="font-semibold text-sm">Dono stages complete — unlock ho gaya</span>
      </div>

      {isMovie ? (
        <div className="space-y-2.5">
          {data.direct_play && data.direct_play_url && (
            showDirect ? (
              <div className="space-y-2.5">
                <div className="relative w-full overflow-hidden rounded-xl border border-stone-300 bg-black">
                  <iframe
                    src={data.direct_play_url}
                    title="Direct player"
                    className="w-full aspect-video"
                    allowFullScreen
                    frameBorder="0"
                    allow="autoplay; fullscreen; encrypted-media"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setShowDirect(false)}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 py-2.5 text-xs text-stone-600 hover:text-stone-900 hover:border-stone-400 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" /> Player band karo
                  </button>
                  <a
                    href={data.direct_play_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 py-2.5 text-xs font-medium text-stone-50 hover:bg-stone-800 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" /> Direct URL kholo
                  </a>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowDirect(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-stone-900 py-3.5 text-sm font-semibold text-stone-50 hover:bg-stone-800 transition-colors"
              >
                <Play className="w-4 h-4" /> Direct Play — player kholo
              </button>
            )
          )}

          {data.stream_path ? (
            <Link
              to={data.stream_path}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold transition-colors ${
                data.direct_play
                  ? "border border-stone-300 text-stone-900 hover:border-stone-900"
                  : "bg-stone-900 text-stone-50 hover:bg-stone-800"
              }`}
            >
              <Film className="w-4 h-4" /> Movie player kholo
            </Link>
          ) : !data.direct_play_url ? (
            <p className="text-center text-sm text-stone-500">Movie link available nahi hai — bot se dobara try karo.</p>
          ) : null}
        </div>
      ) : showPlayer && data.play_url ? (
        <div className="space-y-2.5">
          <div className="relative w-full overflow-hidden rounded-xl border border-stone-300 bg-black">
            {data.play_mode === "stream" ? (
              <video src={data.play_url} controls controlsList="nodownload" playsInline className="w-full aspect-video bg-black" />
            ) : (
              <iframe src={data.play_url} title="Player" className="w-full aspect-video" allowFullScreen frameBorder="0" />
            )}
          </div>
          <button onClick={() => setShowPlayer(false)} className="flex w-full items-center justify-center gap-1.5 py-1 text-xs text-stone-500 hover:text-stone-900">
            <X className="w-3.5 h-3.5" /> Player band karo
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {data.is_video && data.play_url && (
            <button
              onClick={() => setShowPlayer(true)}
              className="flex w-full items-center gap-3 rounded-xl border border-stone-300 px-4 py-3.5 text-left hover:border-stone-900 transition-colors"
            >
              <span className="w-9 h-9 shrink-0 rounded-lg bg-stone-900 flex items-center justify-center">
                <Play className="w-4 h-4 text-stone-50" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-stone-900">Yahin play karein</span>
                <span className="block text-[11px] text-stone-500">Site player me dekho</span>
              </span>
            </button>
          )}

          {botLink ? (
            <>
              <a
                href={botLink}
                className="flex w-full items-center gap-3 rounded-xl border border-stone-300 px-4 py-3.5 hover:border-stone-900 transition-colors"
              >
                <span className="w-9 h-9 shrink-0 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center">
                  <Send className="w-4 h-4 text-stone-900" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-stone-900">Telegram par bhejein</span>
                  <span className="block text-[11px] text-stone-500">Bot chat me file receive karo</span>
                </span>
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={copyLink}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 py-2.5 text-xs text-stone-600 hover:text-stone-900 hover:border-stone-400 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" /> {copied ? "Copy ho gaya" : "Link copy"}
                </button>
                <a
                  href={botLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 py-2.5 text-xs font-medium text-stone-50 hover:bg-stone-800 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Get File
                </a>
              </div>
            </>
          ) : (
            <p className="text-center text-sm text-stone-500">Bot ka username set nahi hai — admin se setup karwao.</p>
          )}
        </div>
      )}
    </div>
  );
}