import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, ScanSearch, Trash2, CheckCircle2, AlertTriangle, ShieldAlert, RefreshCw } from "lucide-react";

export default function AdminDedupe() {
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState({ scanned: 0, total: 0 });
  const [report, setReport] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [message, setMessage] = useState(null);

  const scan = async () => {
    setScanning(true);
    setReport(null);
    setMessage(null);
    setDeleted(0);
    setConfirm(false);
    try {
      const sPage = await base44.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
      const settings = sPage.items[0];
      const scope = settings ? { settings_id: settings.id } : {};
      const total = await base44.entities.FileIndex.count(scope);
      setProgress({ scanned: 0, total });

      const seen = new Set();
      const dupIds = [];
      const samples = [];
      let scanned = 0;
      let cursor = null;
      for (let i = 0; i < 2000; i++) {
        const opts = { limit: 500 };
        if (cursor) opts.cursor = cursor;
        const page = await base44.entities.FileIndex.filter(scope, opts);
        for (const f of page.items || []) {
          scanned++;
          const key = `${f.chat_id}:${f.message_id}`;
          if (seen.has(key)) {
            dupIds.push(f.id);
            if (samples.length < 6) {
              samples.push({ file_name: f.file_name, chat_id: f.chat_id, message_id: f.message_id });
            }
          } else {
            seen.add(key);
          }
        }
        setProgress({ scanned, total });
        if (!page.has_more || !page.next_cursor) break;
        cursor = page.next_cursor;
      }
      setReport({ total, unique: seen.size, duplicates: dupIds.length, ids: dupIds, samples });
    } catch (e) {
      setMessage({ ok: false, text: (e && e.message) || "Scan fail hua — dobara try karo." });
    }
    setScanning(false);
  };

  const remove = async () => {
    if (!report || !report.ids.length) return;
    setDeleting(true);
    setMessage(null);
    let removed = 0;
    try {
      const ids = report.ids;
      for (let i = 0; i < ids.length; i += 300) {
        const chunk = ids.slice(i, i + 300);
        const res = await base44.functions.invoke("indexTools", { action: "delete_ids", ids: chunk });
        if (res.data && res.data.error) throw new Error(res.data.error);
        removed += (res.data && res.data.removed) || 0;
        setDeleted(removed);
      }
      setReport({ ...report, duplicates: 0, ids: [] });
      setConfirm(false);
      setMessage({ ok: true, text: `${removed.toLocaleString("en-IN")} duplicate records hata diye.` });
    } catch (e) {
      setMessage({ ok: false, text: `${removed.toLocaleString("en-IN")} hataye, phir ruk gaya — phir se scan karke bache hue hatao.` });
    }
    setDeleting(false);
  };

  const pct = progress.total ? Math.min(100, Math.round((progress.scanned / progress.total) * 100)) : 0;

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-400" /> Duplicate cleanup
        </h3>
        <button
          onClick={scan}
          disabled={scanning || deleting}
          className="inline-flex items-center gap-1.5 text-xs border border-slate-700 rounded-lg px-3 py-2 text-slate-300 hover:border-slate-500 disabled:opacity-40"
        >
          {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanSearch className="w-3.5 h-3.5" />}
          {report ? "Dobara scan" : "Scan karo"}
        </button>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Har file ek hi channel + message ID se pehchhani jati hai. Scan poore index ko padhta hai aur sirf extra
        copies nishaan lagata hai — delete tumhare confirm karne ke baad hota hai. Ek record hamesha bacha rahega.
      </p>

      {scanning && (
        <div className="space-y-1.5">
          <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[11px] text-slate-500">
            {progress.scanned.toLocaleString("en-IN")} / {progress.total.toLocaleString("en-IN")} records padhe ({pct}%)
          </p>
        </div>
      )}

      {report && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Index total", value: report.total, tone: "text-slate-200" },
              { label: "Unique files", value: report.unique, tone: "text-emerald-400" },
              { label: "Duplicates", value: report.duplicates, tone: "text-amber-400" },
            ].map((c) => (
              <div key={c.label} className="bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2.5">
                <div className={`text-base sm:text-lg font-bold tabular-nums ${c.tone}`}>
                  {Number(c.value || 0).toLocaleString("en-IN")}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{c.label}</div>
              </div>
            ))}
          </div>

          {report.samples && report.samples.length > 0 && (
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-widest text-slate-600">Duplicate samples</p>
              {report.samples.map((s, i) => (
                <div key={i} className="text-[11px] font-mono text-slate-500 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-1.5 truncate">
                  {s.file_name} · #{s.message_id}
                </div>
              ))}
            </div>
          )}

          {report.duplicates > 0 && !confirm && (
            <button
              onClick={() => setConfirm(true)}
              className="inline-flex items-center gap-1.5 text-xs bg-amber-500/15 border border-amber-500/40 text-amber-300 rounded-lg px-3 py-2 hover:bg-amber-500/25"
            >
              <Trash2 className="w-3.5 h-3.5" /> Duplicates hatao ({report.duplicates.toLocaleString("en-IN")})
            </button>
          )}

          {report.duplicates > 0 && confirm && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={remove}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 text-xs bg-rose-500/15 border border-rose-500/40 text-rose-300 rounded-lg px-3 py-2 hover:bg-rose-500/25 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                {deleting ? `${deleted.toLocaleString("en-IN")} / ${report.duplicates.toLocaleString("en-IN")}` : "Haan, pakka hatao"}
              </button>
              <button
                onClick={() => setConfirm(false)}
                disabled={deleting}
                className="text-xs text-slate-400 border border-slate-700 rounded-lg px-3 py-2 hover:text-slate-200 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          )}

          {report.duplicates === 0 && (
            <p className="text-xs text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" /> Index clean hai — koi duplicate nahi.
            </p>
          )}
        </div>
      )}

      {message && (
        <p className={`text-xs flex items-center gap-1.5 ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>
          {message.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />} {message.text}
        </p>
      )}

      {deleted > 0 && !message && (
        <p className="text-xs text-slate-400 flex items-center gap-1.5">
          <RefreshCw className="w-3.5 h-3.5" /> {deleted.toLocaleString("en-IN")} records delete ho rahe hain…
        </p>
      )}
    </div>
  );
}