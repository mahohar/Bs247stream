import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Loader2, Download, ArrowLeft, Film, AlertTriangle, Copy } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";
import TelegramFilePlayer from "@/components/stream/TelegramFilePlayer";
import Seo from "@/components/Seo";

function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (!n) return "";
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.round(n / 1024)} KB`;
}

export default function TgWatch() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const token = new URLSearchParams(window.location.search).get("t") || "";

  useEffect(() => {
    if (!token) { setError("The link is incomplete."); return; }
    let cancelled = false;
    setData(null);
    setError('');
    base44.functions.invoke('streamLink', { action: 'resolve', token })
      .then((res) => {
        if (cancelled) return;
        const result = res.data || {};
        if (result.error) setError(result.message || result.error);
        else setData(result);
      })
      .catch((e) => { if (!cancelled) setError(e?.response?.data?.message || 'Could not load this file. Check the streaming service and source-channel access.'); });
    return () => { cancelled = true; };
  }, [token]);

  const copy = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    } catch (e) {}
  };

  if (!token || error) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
        <Seo title="Bs247 Watch — Link Not Valid" path="/watch" noindex />
        <div className="text-center space-y-3">
          <AlertTriangle className="w-7 h-7 mx-auto text-amber-400" />
          <p className="text-sm text-slate-400">{error || "This link is invalid."}</p>
          <Link to="/" className="text-sm text-sky-400 hover:underline">Back to Home</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
      </div>
    );
  }

  const notReady = !data.stream_ready;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title={data.file_name ? `Watch ${data.file_name} Online` : "Bs247 Watch"}
        description="Play or download your unlocked file on Bs247."
        path="/watch"
        noindex
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
        <nav className="py-5">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
        </nav>

        <h1 className="text-base sm:text-xl font-semibold leading-snug break-words">{data.file_name || "File"}</h1>
        <p className="mt-1 text-[11px] text-slate-500">
          {data.expired ? "This link has expired — get a new one from the bot." : "This link is valid for 7 days"}
        </p>

        {notReady ? (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-400" />
            <p className="text-xs text-amber-200/80">
              The media source is unavailable. The admin must restore the streaming service and give its
              Telegram account access to the original source channel.
            </p>
          </div>
        ) : data.is_video ? (
          <>
            <TelegramFilePlayer key={data.stream_url} src={data.stream_url} />
            <p className="mt-2 text-[11px] text-slate-500">
              {data.size ? `${formatSize(data.size)} file · ` : ''}
              {data.via === 'botapi' ? 'Delivered securely from Telegram.' : 'Delivered directly by the streaming service with seeking handled by that service.'}
            </p>
          </>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-5">
            <Film className="w-5 h-5 text-sky-400 shrink-0" />
            <p className="text-sm text-slate-400">This file is not a video — use the download button.</p>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <a
            href={data.download_url}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-3 text-sm font-semibold text-white hover:from-sky-400 hover:to-indigo-400"
          >
            <Download className="w-4 h-4" /> Download
          </a>
          <button
            onClick={() => copy(data.stream_url, "stream")}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 py-3 text-sm text-slate-300 hover:border-slate-500"
          >
            <Copy className="w-4 h-4" /> {copied === "stream" ? "Copied" : "Copy stream link"}
          </button>
          <button
            onClick={() => copy(data.download_url, "download")}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 py-3 text-sm text-slate-300 hover:border-slate-500"
          >
            <Copy className="w-4 h-4" /> {copied === "download" ? "Copied" : "Copy download link"}
          </button>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
          Playback happens in your own browser — MP4/WebM files play directly. Browser support for MKV is
          limited, so use Download for those files.
        </p>
      </div>

      <SiteFooter variant="dark" />
    </div>
  );
}