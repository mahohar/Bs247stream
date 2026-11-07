import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Loader2, Download, ArrowLeft, Film, AlertTriangle, Copy } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";

function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (!n) return "";
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.round(n / 1024)} KB`;
}

export default function TgWatch() {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const token = new URLSearchParams(window.location.search).get("t") || "";

  useEffect(() => {
    if (!token) { setError("The link is incomplete."); return; }
    base44.functions.invoke("streamLink", { action: "resolve", token })
      .then((res) => {
        const d = res.data || {};
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => setError("Could not load the file info."));
  }, [token]);

  // Chunk info — kitne MB ke tukdon me stream hoga
  useEffect(() => {
    if (!data?.is_video || !data?.stream_url) return;
    let cancelled = false;
    fetch(`${data.stream_url}${data.stream_url.includes("?") ? "&" : "?"}info=1`)
      .then((r) => r.json())
      .then((m) => {
        if (!cancelled && m && m.ok) setMeta(m);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [data?.stream_url, data?.is_video]);

  const copy = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    } catch (e) {}
  };

  if (!token || error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6">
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
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-sky-400" />
      </div>
    );
  }

  const notReady = !data.bridge_ready;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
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
              The streaming service is not connected yet. Add your filebot URL and bot token in the admin panel and
              run Test — this link will work after that.
            </p>
          </div>
        ) : data.is_video ? (
          <>
            <div className="mt-4 overflow-hidden rounded-2xl border border-slate-800 bg-black">
              <video
                src={data.stream_url}
                controls
                playsInline
                preload="metadata"
                className="w-full aspect-video bg-black"
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {meta?.size ? `${formatSize(meta.size)} file · ` : ""}
              loads in {formatSize(meta?.chunk || 4 * 1024 * 1024)} chunks while playing — the whole file is
              never downloaded at once.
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