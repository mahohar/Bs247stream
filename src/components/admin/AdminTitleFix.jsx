import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Play, Pause, Tags, RefreshCw, Zap } from "lucide-react";

export default function AdminTitleFix() {
  const [job, setJob] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fast, setFast] = useState(false);
  const [error, setError] = useState("");
  const fastRef = useRef(false);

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

  // Fast run: jab tak tab khula hai, ek ke baad ek batch chalta rehta hai (5-min wait nahi)
  const startFast = async () => {
    if (fastRef.current) return;
    fastRef.current = true;
    setFast(true);
    setError("");
    try {
      while (fastRef.current) {
        const res = await base44.functions.invoke("teraboxTitleFix", {});
        const data = res.data || {};
        if (data.error) { setError(data.error); break; }
        await load();
        if (data.done || !data.running) break;
      }
    } catch (e) {
      setError(e?.response?.data?.error || "Fast run ruk gaya — dobara try karo.");
    }
    fastRef.current = false;
    setFast(false);
  };

  const stopFast = () => {
    fastRef.current = false;
    setFast(false);
  };

  const running = !!job?.running;

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
          <Tags className="w-4 h-4 shrink-0 text-sky-400" /> Purane titles + thumbnails fix karo
        </h2>
        <button onClick={() => load().catch(() => {})} className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-200">
          <RefreshCw className="w-3 h-3" /> Refresh
        </button>
      </div>

      <p className="text-sm text-slate-400 leading-relaxed">
        Pehle import hui entries me title link ka code pada hai aur thumbnail khaali hota hai. Ye background me har 5 minute
        me ek batch ka <span className="text-slate-200">asli file name aur thumbnail</span> TeraBox API se laa kar save karta
        hai — titles khatam hone ke baad thumbnails bharne lagta hai. Tab khula rakhne ki zaroorat nahi; rokna ho to Pause
        dabao.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-emerald-400">{(job?.fixed || 0).toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">title fix</div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-sky-400">{(job?.thumbs || 0).toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">thumbnail aaye</div>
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

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => toggle(!running)}
          disabled={busy}
          className={`inline-flex items-center gap-2 text-sm font-medium rounded-xl px-4 py-2.5 disabled:opacity-50 ${running ? "border border-slate-700 text-slate-300 hover:border-slate-500" : "bg-gradient-to-r from-sky-500 to-indigo-500 text-white"}`}
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? "Pause karo" : "Start karo"}
        </button>
        {running && (
          <button
            onClick={fast ? stopFast : startFast}
            className={`inline-flex items-center gap-2 text-sm font-medium rounded-xl px-4 py-2.5 ${fast ? "border border-slate-700 text-slate-300 hover:border-slate-500" : "bg-gradient-to-r from-emerald-500 to-teal-500 text-white"}`}
          >
            {fast ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            {fast ? "Fast run band karo" : "Fast run karo"}
          </button>
        )}
      </div>

      {fast && <p className="text-[11px] text-emerald-400/80">Fast run chal raha hai — tab khula rakho, batches back-to-back chalte hain.</p>}

      {job?.last_run && <p className="text-[11px] text-slate-600">Last run: {new Date(job.last_run).toLocaleString("en-IN")}</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}
    </div>
  );
}