import { useEffect, useState } from "react";
import { Play, Loader2, Send, Trash2 } from "lucide-react";
import { adminRequest, adminPaths } from "@/lib/adminApi";

export default function WorkerCard() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const res = await adminRequest(adminPaths.status);
      setData(res);
      setError("");
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (action, path) => {
    setBusy(action);
    setNote("");
    setError("");
    try {
      const res = await adminRequest(path);
      const msg =
        action === "forward"
          ? `Batch done — ${res.copied || 0} files copied, ${res.remaining ?? 0} remaining.`
          : `Delete sweep done — ${res.deleted || 0} deleted, ${res.retry_pending || 0} retrying.`;
      setNote(msg);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };

  const forward = (data && data.forward) || {};
  const auto = (data && data.autodelete) || {};
  const pct = forward.total ? Math.min(100, Math.round((forward.done / forward.total) * 100)) : 0;

  return (
    <section className="neon-panel p-5">
      <h2 className="font-heading text-sm font-semibold tracking-tight">Worker (credit-free)</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Forwarding aur auto-delete Vercel par chalte hain, Base44 credits nahi lagte.
      </p>

      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}
      {note && <p className="mt-3 text-xs text-primary">{note}</p>}

      <div className="mt-4 rounded-2xl bg-card/60 p-4 neu-inset">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Forwarding</span>
          <span className={forward.running ? "text-primary" : "text-muted-foreground"}>
            {forward.running ? "running" : "stopped"}
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-background">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {forward.done || 0} done · {forward.failed || 0} failed · {forward.remaining || 0} left
          {forward.skipped_chats ? ` · ${forward.skipped_chats} channel(s) skipped` : ""}
        </p>
        {forward.last_error && <p className="mt-2 text-[11px] text-destructive">{forward.last_error}</p>}
      </div>

      <div className="mt-3 rounded-2xl bg-card/60 p-4 neu-inset">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">Auto-delete queue</span>
          <span className="text-muted-foreground">{auto.pending || 0} pending</span>
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          onClick={() => run("forward", adminPaths.forward)}
          disabled={Boolean(busy)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy === "forward" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Run one forward batch
        </button>
        <button
          onClick={() => run("autodelete", adminPaths.autodelete)}
          disabled={Boolean(busy)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-card px-3 py-2.5 text-xs font-semibold neu-soft disabled:opacity-60"
        >
          {busy === "autodelete" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          Run delete sweep
        </button>
      </div>

      <button
        onClick={load}
        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-card/60 px-3 py-2 text-[11px] font-semibold text-muted-foreground"
      >
        <Play className="h-3.5 w-3.5" /> Refresh status
      </button>
    </section>
  );
}