import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Send, AlertTriangle, Play, Square, RotateCcw, Timer } from "lucide-react";

export default function AdminForward() {
  const [target, setTarget] = useState("");
  const [st, setSt] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const timerRef = useRef(null);

  const load = async () => {
    try {
      const r = await base44.functions.invoke("forwardFiles", { action: "status" });
      setSt(r.data);
      setTarget((t) => t || r.data.target);
    } catch (e) {}
  };

  useEffect(() => {
    load();
    timerRef.current = setInterval(load, 5000);
    return () => clearInterval(timerRef.current);
  }, []);

  // Start/Resume dabate hi turant batches chalao — schedule ka intezaar nahi
  useEffect(() => {
    if (!st?.running || st?.paused) return;
    let stop = false;
    (async () => {
      while (!stop) {
        try {
          const r = await base44.functions.invoke("forwardFiles", { action: "auto" });
          if (r.data && !stop) setSt(r.data);
        } catch (e) {}
        if (stop) break;
        // Batches ke beech gap — total speed flood-safe (~12-14 files/min) rehti hai
        await new Promise((res) => setTimeout(res, 30000));
      }
    })();
    return () => { stop = true; };
  }, [st?.running, st?.paused]);

  const run = async (action, extra = {}) => {
    setBusy(true);
    setMessage(null);
    try {
      const r = await base44.functions.invoke("forwardFiles", { action, ...extra });
      setSt(r.data);
      if (r.data && r.data.error) {
        setMessage({ ok: false, text: r.data.error });
      }
    } catch (e) {
      const msg = e?.response?.data?.error || "Something went wrong — please try again.";
      setMessage({ ok: false, text: msg });
    }
    setBusy(false);
  };

  const start = () => {
    if (!target.trim()) { setMessage({ ok: false, text: "Enter the target channel ID first." }); return; }
    run("start", { target: target.trim() });
  };

  const resume = () => run("start", { target: (st?.target || target).trim(), reset: false });

  const stop = () => run("stop");

  const total = st?.total || 0;
  const processed = (st?.done || 0) + (st?.failed || 0);
  const pct = total ? Math.min(100, Math.round((processed / total) * 100)) : 0;

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base"><Send className="w-4 h-4 shrink-0 text-sky-400" /> Forward All Files</h2>
        <p className="text-xs text-slate-500 -mt-2">
          Files from every indexed channel in the database are copied into one target channel. Source channels are not affected — the files stay where they are. The bot must be an admin in the target channel.
        </p>
        <input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="-1001234567890 ya @channelusername"
          className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500/60"
        />
        <div className="flex flex-wrap gap-3">
          {(!st?.running) && (
            processed > 0 && st?.target ? (
              <button onClick={resume} disabled={busy} className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-medium rounded-xl px-6 py-3 disabled:opacity-50 transition-all">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} Resume
              </button>
            ) : null
          )}
          {(!st?.running) && (
            <button onClick={start} disabled={busy || !target.trim()} className="inline-flex items-center gap-2 border border-slate-700 text-slate-200 hover:border-slate-500 rounded-xl px-6 py-3 disabled:opacity-50 transition-all">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />} Start Fresh
            </button>
          )}
          {st?.running && (
            <button onClick={stop} disabled={busy} className="inline-flex items-center gap-2 border border-rose-500/40 text-rose-300 hover:bg-rose-500/10 rounded-xl px-6 py-3 disabled:opacity-50 transition-all">
              <Square className="w-4 h-4" /> Stop
            </button>
          )}
          {st?.running && !st?.paused && (
            <span className="inline-flex items-center gap-2 text-sm text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {st?.busy ? "Copying files…" : "Forwarding is running…"}
            </span>
          )}
          {st?.running && st?.paused && (
            <span className="inline-flex items-center gap-2 text-sm text-amber-400">
              <Timer className="w-4 h-4" /> Flood cooldown — resumes on its own in {st.paused_seconds}s
            </span>
          )}
        </div>

        {st && (
          <div className="space-y-2 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-400">
              <span>{processed.toLocaleString("en-IN")} / {total.toLocaleString("en-IN")} files</span>
              <span className="text-emerald-400">done: {(st.done || 0).toLocaleString("en-IN")}</span>
              <span className="text-rose-400">fail: {(st.failed || 0).toLocaleString("en-IN")}</span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        {st?.last_error && (
          <p className="text-sm text-amber-400 flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /> {st.last_error}</p>
        )}
        {message && <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>}
      </div>

      <div className="flex items-start gap-3 bg-emerald-500/5 border border-emerald-500/25 rounded-2xl p-5">
        <Timer className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <p className="text-xs text-emerald-200/80 leading-relaxed">
          Forwarding now runs on the server — files keep going even with your browser or laptop closed. The speed is flood-safe (~12-14 files per minute, inside Telegram&apos;s limits). If a flood limit ever hits, the system pauses on its own and resumes after the cooldown — you do not need to press anything. It continues exactly where it stopped.
        </p>
      </div>
    </div>
  );
}