import { useState } from "react";
import { Play, Send, Download, CheckCircle2, Copy, AlertTriangle, X } from "lucide-react";

export default function UnlockDelivery({ playUrl, playMode, isVideo, botLink }) {
  const [showPlayer, setShowPlayer] = useState(false);
  const [copied, setCopied] = useState(false);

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
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2 text-emerald-400">
        <CheckCircle2 className="w-6 h-6" />
        <span className="font-semibold">File unlock ho gayi!</span>
      </div>

      {showPlayer && playUrl ? (
        <div className="space-y-2.5">
          <div className="relative w-full overflow-hidden rounded-xl border border-slate-800 bg-black">
            {playMode === "stream" ? (
              <video
                src={playUrl}
                controls
                controlsList="nodownload"
                playsInline
                className="w-full aspect-video bg-black"
              />
            ) : (
              <iframe
                src={playUrl}
                title="Player"
                className="w-full aspect-video"
                allowFullScreen
                frameBorder="0"
              />
            )}
          </div>
          <button
            onClick={() => setShowPlayer(false)}
            className="flex items-center justify-center gap-1.5 w-full text-xs text-slate-400 hover:text-slate-200 py-1"
          >
            <X className="w-3.5 h-3.5" /> Player band karo
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Option 1 — site par play */}
          {isVideo && playUrl && (
            <button
              onClick={() => setShowPlayer(true)}
              className="flex items-center gap-3 w-full border border-sky-500/40 bg-sky-500/5 hover:bg-sky-500/10 rounded-xl px-4 py-3.5 text-left transition-colors"
            >
              <span className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
                <Play className="w-4 h-4 text-sky-400" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-100">Yahin play karein</span>
                <span className="block text-[11px] text-slate-500">Site par video player me dekho</span>
              </span>
            </button>
          )}

          {isVideo && !playUrl && (
            <div className="flex items-start gap-2.5 border border-amber-500/25 bg-amber-500/5 rounded-xl px-4 py-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
              <p className="text-[11px] leading-relaxed text-amber-200/80">
                Site player abhi is file ke liye available nahi hai.
                Neeche se Telegram par file le lein — wahan Telegram ke player me play hogi.
              </p>
            </div>
          )}

          {/* Option 2 — Telegram par bhejein */}
          {botLink ? (
            <>
              <a
                href={botLink}
                className="flex items-center gap-3 w-full border border-slate-700 bg-slate-950/60 hover:border-sky-500/50 rounded-xl px-4 py-3.5 transition-colors"
              >
                <span className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/25 flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4 text-sky-400" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-100">Telegram par bhejein</span>
                  <span className="block text-[11px] text-slate-500">Bot chat me file receive karo</span>
                </span>
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={copyLink}
                  className="flex items-center justify-center gap-1.5 text-xs text-slate-400 border border-slate-700 rounded-lg py-2.5 hover:text-slate-200 hover:border-slate-500 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" /> {copied ? "Copy ho gaya" : "Link copy"}
                </button>
                <a
                  href={botLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 text-xs text-white bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 rounded-lg py-2.5 font-medium"
                >
                  <Download className="w-3.5 h-3.5" /> Get File
                </a>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 text-center">Bot ka username set nahi hai — admin se setup karwao.</p>
          )}
        </div>
      )}
    </div>
  );
}