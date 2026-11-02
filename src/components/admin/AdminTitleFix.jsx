import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Play, Pause, Tags, RefreshCw } from "lucide-react";

export default function AdminTitleFix() {
  const [job, setJob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const page = await base44.entities.TitleFixJob.filter({ singleton: true }, { limit: 1 });
    setJob(page.items[0] || { running: false, fixed: 0, failed: 0, scanned: 0 });
  };

  useEffect(() => {
    load().catch(() => setError("Status load nahi hua."));
  }, []);

  const toggle = async (running) => {
    setBusy(true);
    setError("");
    try {
      const page = await base44.entities.TitleFixJob.filter({ singleton: true }, { limit: 1 });
      const existing = page.items[0];
      if (existing) await base44.entities.TitleFixJob.update(existing.id, { running });
      else await base44.entities.TitleFixJob.create({ singleton: true, running, fixed: 0, failed: 0, scanned: 0 });
      await load();
    } catch (e) {
      setError("Save nahi hua — dobara try karo.");
    }
    setBusy(false);
  };

  const running = !!job?.running;

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
          <Tags className="w-4 h-4 shrink-0 text-sky-400" /> Purane titles fix karo
        </h2>
        <button onClick={() => load().catch(() => {})} className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-200">
          <RefreshCw className="w-3 h-3" /> Refresh
        </button>
      </div>

      <p className="text-sm text-slate-400 leading-relaxed">
        Pehle import hui entries me title link ka code pada hai. Ye background me har 5 minute me ek batch ka{" "}
        <span className="text-slate-200">asli file name</span> fetch karke title aur search key update karta hai — tab bot
        search me bhi sahi naam aate hain. Tab khula rakhne ki zaroorat nahi; rokna ho to Pause dabao.
      </p>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-emerald-400">{(job?.fixed || 0).toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">fix ho gaye</div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-rose-400">{(job?.failed || 0).toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">link dead</div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-slate-200">{(job?.scanned || 0).toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">check kiye</div>
        </div>
      </div>

      <button
        onClick={() => toggle(!running)}
        disabled={busy}
        className={`inline-flex items-center gap-2 text-sm font-medium rounded-xl px-4 py-2.5 disabled:opacity-50 ${running ? "border border-slate-700 text-slate-300 hover:border-slate-500" : "bg-gradient-to-r from-sky-500 to-indigo-500 text-white"}`}
      >
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        {running ? "Pause karo" : "Start karo"}
      </button>

      {job?.last_run && <p className="text-[11px] text-slate-600">Last run: {new Date(job.last_run).toLocaleString("en-IN")}</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}
    </div>
  );
}