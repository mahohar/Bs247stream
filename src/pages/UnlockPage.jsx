import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import {
  Lock, Clock, MousePointerClick, Download, CheckCircle2, XCircle,
  Loader2, Send, FileVideo, ShieldCheck,
} from "lucide-react";

export default function UnlockPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [visited, setVisited] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [unlocking, setUnlocking] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [unlockError, setUnlockError] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!token) { setError("Unlock link missing hai."); setLoading(false); return; }
    (async () => {
      try {
        const res = await base44.functions.invoke("unlockCheck", { token });
        const d = res.data;
        if (d.error === "invalid_token") { setError("Ye unlock link galat hai."); }
        else if (d.expired) { setError("Ye link expire ho gaya hai. Bot me dobara file search karo."); }
        else {
          setData(d);
          setUnlocked(!!d.unlocked);
          const vis = {};
          (d.clicked_indexes || []).forEach((i) => { vis[i] = true; });
          setVisited(vis);
          setSecondsLeft(d.unlocked ? 0 : (d.remaining_seconds != null ? d.remaining_seconds : d.unlock_seconds));
        }
      } catch (e) {
        setError("Link check nahi ho paya. Dobara try karo.");
      }
      setLoading(false);
    })();
  }, [token]);

  useEffect(() => {
    if (!data || data.unlocked) return;
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => (s <= 1 ? (clearInterval(timerRef.current), 0) : s - 1));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [data]);

  const adLinks = (data?.ad_links || []).map((l, i) => {
    const idx = l.indexOf("::");
    const label = idx === -1 ? `Sponsor Link ${i + 1}` : l.slice(0, idx).trim();
    const url = idx === -1 ? l : l.slice(idx + 2).trim();
    return { label: label || `Sponsor Link ${i + 1}`, url };
  }).filter((a) => a.url);

  const clickedCount = Object.values(visited).filter(Boolean).length;
  const timerDone = secondsLeft === 0;
  const canUnlock = !unlocked && timerDone && clickedCount >= adLinks.length && adLinks.length >= 0;

  const handleUnlock = async () => {
    setUnlocking(true);
    setUnlockError(null);
    try {
      const res = await base44.functions.invoke("unlockComplete", { token });
      if (res.data.error === "wait") {
        setSecondsLeft(res.data.remaining_seconds);
        setUnlockError("Timer abhi baaki hai — thoda ruk kar phir try karo.");
      } else if (res.data.error === "expired") {
        setError("Ye link expire ho gaya hai. Bot me dobara search karo.");
      } else {
        setUnlocked(true);
      }
    } catch (e) {
      setUnlockError("Unlock nahi ho paya. Dobara try karo.");
    }
    setUnlocking(false);
  };

  const getBotLink = data?.bot_username
    ? `https://t.me/${data.bot_username}?start=getfile_${token}`
    : null;

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[30rem] h-[30rem] bg-sky-500/15 rounded-full blur-[120px]" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-7">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-sky-500/30 mb-4">
            <Send className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">File Unlock</h1>
          <p className="text-sm text-slate-500 mt-1">AutoFilter Bot</p>
        </div>

        {loading && (
          <div className="flex flex-col items-center py-14 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
            <p className="mt-4 text-sm">Link check ho raha hai...</p>
          </div>
        )}

        {error && !loading && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-8 text-center">
            <XCircle className="w-10 h-10 text-rose-400 mx-auto mb-4" />
            <p className="text-slate-300">{error}</p>
          </div>
        )}

        {data && !error && !loading && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 backdrop-blur space-y-5">
            {/* File card */}
            <div className="flex items-center gap-4 bg-slate-950/60 border border-slate-800 rounded-xl p-4">
              <div className="w-11 h-11 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center shrink-0">
                <FileVideo className="w-5 h-5 text-sky-400" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-widest text-slate-500">Aapki file</div>
                <div className="font-semibold truncate">{data.file_name}</div>
              </div>
            </div>

            {unlocked ? (
              <div className="text-center py-4 space-y-5">
                <div className="flex items-center justify-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-6 h-6" />
                  <span className="font-semibold">File unlock ho gayi!</span>
                </div>
                {getBotLink ? (
                  <a
                    href={getBotLink}
                    className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-semibold rounded-xl py-3.5 shadow-lg shadow-sky-500/25 transition-all"
                  >
                    <Download className="w-5 h-5" /> Get File — Bot me kholo
                  </a>
                ) : (
                  <p className="text-sm text-slate-400">Bot ka username set nahi hai — admin se setup karwao.</p>
                )}
                <p className="text-xs text-slate-500">Button dabate hi bot chat khulega — wahan file receive karo.</p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Steps */}
                <div className="space-y-2.5">
                  {adLinks.map((ad, i) => (
                    <a
                      key={i}
                      href={ad.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        setVisited((v) => ({ ...v, [i]: true }));
                        base44.functions.invoke("unlockVisit", { token, index: i }).catch(() => {});
                      }}
                      className={`flex items-center justify-between w-full border rounded-xl px-4 py-3 transition-colors ${
                        visited[i]
                          ? "border-emerald-500/40 bg-emerald-500/5"
                          : "border-slate-700 bg-slate-950/60 hover:border-sky-500/50"
                      }`}
                    >
                      <span className="flex items-center gap-3 text-sm">
                        <MousePointerClick className={`w-4 h-4 ${visited[i] ? "text-emerald-400" : "text-sky-400"}`} />
                        {ad.label}
                      </span>
                      {visited[i]
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        : <span className="text-xs text-slate-500">Click karo</span>}
                    </a>
                  ))}
                </div>

                {/* Progress */}
                <p className="text-xs text-center text-slate-400">
                  {clickedCount}/{adLinks.length} sponsor links done ·{" "}
                  {timerDone ? "timer complete ✓" : `timer me ${fmt(secondsLeft)} baaki`}
                </p>

                {/* Timer */}
                <div className="flex items-center justify-center gap-3 bg-slate-950/60 border border-slate-800 rounded-xl py-3.5">
                  <Clock className={`w-5 h-5 ${timerDone ? "text-emerald-400" : "text-sky-400"}`} />
                  {timerDone ? (
                    <span className="text-sm text-emerald-400 font-medium">Timer complete ✓</span>
                  ) : (
                    <span className="font-mono text-xl font-semibold tabular-nums">{fmt(secondsLeft)}</span>
                  )}
                </div>

                {/* Unlock button */}
                <button
                  onClick={handleUnlock}
                  disabled={!canUnlock || unlocking}
                  className={`flex items-center justify-center gap-2 w-full font-semibold rounded-xl py-3.5 transition-all ${
                    canUnlock
                      ? "bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white shadow-lg shadow-sky-500/25"
                      : "bg-slate-800 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  {unlocking ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> Unlock ho raha hai...</>
                  ) : unlocked ? (
                    <><CheckCircle2 className="w-5 h-5" /> Unlocked</>
                  ) : (
                    <><Lock className="w-5 h-5" /> {canUnlock ? "Unlock File" : "Locked — steps complete karo"}</>
                  )}
                </button>

                {unlockError && (
                  <p className="text-xs text-rose-400 text-center">{unlockError}</p>
                )}

                <div className="flex items-center gap-2 text-[11px] text-slate-600 justify-center">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Saare sponsor links click karo + timer complete karo, phir unlock button active hoga.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}