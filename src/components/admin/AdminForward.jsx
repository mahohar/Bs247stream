import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Send, AlertTriangle, Play, Square, RotateCcw, Timer, Clock, RefreshCw, CheckCircle2 } from "lucide-react";

const fmt = (n) => (Number(n) || 0).toLocaleString("en-IN");

const ago = (iso) => {
  if (!iso) return "not yet";
  const diff = Date.now() - Date.parse(iso);
  if (!Number.isFinite(diff) || diff < 0) return "just now";
  const s = Math.round(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.round(m / 60)}h ago`;
};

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

  const rewind = () => {
    if (!window.confirm("This sends every indexed file again from the first one, so files already in the target channel will be copied a second time. Continue?")) return;
    run("rewind", { target: (st?.target || target).trim() });
  };

  const stop = () => run("stop");
  const retryChats = () => run("retry_chats");

  const total = st?.total || 0;
  const done = st?.done || 0;
  const failed = st?.failed || 0;
  const processed = done + failed;
  const remaining = st?.remaining ?? Math.max(0, total - processed);
  const pct = total ? Math.min(100, Math.round((processed / total) * 100)) : 0;
  const skipped = st?.skipped_chats || [];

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
          placeholder="-1001234567890 or @channelusername"
          className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500/60"
        />
        <div className="flex flex-wrap gap-3">
          {!st?.running && (
            <button onClick={start} disabled={busy || !target.trim()} className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-medium rounded-xl px-6 py-3 disabled:opacity-50 transition-all">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />} {processed > 0 ? "Resume" : "Start"}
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
              {st?.busy ? "Copying files…" : "Waiting for the next batch…"}
            </span>
          )}
          {st?.running && st?.paused && (
            <span className="inline-flex items-center gap-2 text-sm text-amber-400">
              <Timer className="w-4 h-4" /> Telegram flood cooldown — resumes by itself in {st.paused_seconds}s
            </span>
          )}
        </div>

        {st && (
          <div className="space-y-2 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-400">
              <span>{fmt(processed)} / {fmt(total)} files</span>
              <span className="text-emerald-400">copied: {fmt(done)}</span>
              <span className="text-rose-400">failed: {fmt(failed)}</span>
              <span className="text-sky-300">left: {fmt(remaining)}</span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Last batch: {ago(st.last_tick)}</span>
              <span className="inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" /> Flood cooldowns: {fmt(st.flood_pauses)}</span>
              <span>Speed: ~{st.per_minute || 20} files/min (server-side)</span>
            </div>
          </div>
        )}

        {st?.caught_up && st?.running && remaining > 0 && (
          <p className="text-sm text-amber-400 flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /> Nothing new in the queue right now — waiting for freshly indexed files.</p>
        )}
        {st?.caught_up && st?.running && remaining === 0 && (
          <p className="text-sm text-emerald-400 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" /> All indexed files have been forwarded.</p>
        )}

        {skipped.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 space-y-2">
            <p className="text-xs font-semibold text-amber-200">
              {skipped.length} source channel{skipped.length > 1 ? "s" : ""} skipped — the bot cannot read them
            </p>
            <p className="text-[11px] leading-relaxed text-amber-200/80">
              Add the bot as an admin in that channel, then press retry. Their files are queued from the start again.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {skipped.map((c) => (
                <code key={c} className="rounded bg-slate-950/60 px-2 py-1 text-[11px] text-amber-200">{c}</code>
              ))}
              <button
                onClick={retryChats}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 px-3 py-1.5 text-[11px] font-semibold text-amber-200 disabled:opacity-50"
              >
                {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3 h-3" />} Retry skipped channels
              </button>
            </div>
          </div>
        )}

        {(st?.chat_errors || []).filter((e) => !skipped.includes(e.chat_id)).length > 0 && (
          <div className="space-y-1 text-[11px] text-amber-300/90">
            {(st.chat_errors || []).filter((e) => !skipped.includes(e.chat_id)).map((e) => (
              <p key={e.chat_id} className="flex items-start gap-1.5">
                <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" />
                <span><code>{e.chat_id}</code> — {e.error}</span>
              </p>
            ))}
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
          Forwarding runs on the server — files keep going even with your browser or laptop closed. The speed is flood-safe (~20 files per minute, inside Telegram&apos;s limits), so a flood cooldown is rare; when one happens the system pauses and resumes by itself, and nothing is skipped because of it. It always continues exactly where it stopped.
        </p>
      </div>

      {processed > 0 && (
        <button onClick={rewind} disabled={busy} className="text-[11px] text-slate-500 underline underline-offset-4 transition-colors hover:text-rose-400">
          Start over from the first file (sends everything again)
        </button>
      )}
    </div>
  );
}