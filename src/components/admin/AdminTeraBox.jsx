import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Upload, Loader2, CheckCircle2, AlertTriangle, Download, FileJson, Database } from "lucide-react";
import { parseTeraBoxFile } from "@/lib/teraboxData";
import { enrichRows } from "@/lib/teraboxMeta";

const BATCH = 300;

const SAMPLE_JSON = `[
  {
    "title": "Sample Movie 2025 1080p",
    "link": "https://1024terabox.com/s/XXXXXXXX",
    "thumbnail_url": "https://example.com/thumb.jpg",
    "size": "1.2 GB"
  }
]`;

const SAMPLE_CSV = `title,link,thumbnail_url,size
Sample Movie 2025 1080p,https://1024terabox.com/s/XXXXXXXX,https://example.com/thumb.jpg,1.2 GB`;

export default function AdminTeraBox() {
  const [rows, setRows] = useState([]);
  const [fileName, setFileName] = useState("");
  const [total, setTotal] = useState(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState("");
  const [result, setResult] = useState(null);

  const refreshTotal = () => {
    base44.entities.TeraBoxItem.count()
      .then(setTotal)
      .catch(() => {});
  };

  useEffect(() => {
    refreshTotal();
  }, []);

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setResult(null);
    setProgress(0);
    setFileName(file.name);
    try {
      const parsed = parseTeraBoxFile(await file.text(), file.name);
      setRows(parsed);
      if (!parsed.length) setResult({ error: "File me koi valid TeraBox link nahi mila." });
    } catch {
      setRows([]);
      setResult({ error: "File parse nahi hui — CSV ya JSON check karo." });
    }
  };

  const start = async () => {
    if (!rows.length || importing) return;
    setImporting(true);
    setResult(null);
    setProgress(0);
    let inserted = 0;
    let duplicate = 0;
    let skipped = 0;
    try {
      let prepared = rows;
      const missing = rows.filter((r) => !r.title || !r.thumbnail_url).length;
      if (missing) {
        setPhase(`Title aur thumbnail la rahe hain (0/${missing})…`);
        prepared = await enrichRows(rows, (done, total) => {
          setPhase(`Title aur thumbnail la rahe hain (${done}/${total})…`);
          setProgress(Math.round((done / total) * 70));
        });
        setRows(prepared);
      }

      setPhase("Records save ho rahe hain…");
      for (let i = 0; i < prepared.length; i += BATCH) {
        const batch = prepared.slice(i, i + BATCH);
        const res = await base44.functions.invoke("teraboxImport", { items: batch });
        const data = res.data || {};
        if (data.error) throw new Error(data.error);
        inserted += data.inserted || 0;
        duplicate += data.duplicate || 0;
        skipped += data.skipped || 0;
        setProgress(Math.round(((i + batch.length) / prepared.length) * 100));
      }
      setResult({ inserted, duplicate, skipped, total: prepared.length });
      refreshTotal();
    } catch (e) {
      setResult({ error: e?.response?.data?.error || e.message || "Import fail hua." });
    }
    setPhase("");
    setImporting(false);
  };

  const downloadSample = (content, name, type) => {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
            <FileJson className="w-4 h-4 shrink-0 text-sky-400" /> Import TeraBox (CSV / JSON)
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            <Database className="w-3.5 h-3.5" />
            {total != null ? `${total.toLocaleString("en-IN")} records in DB` : "loading…"}
          </span>
        </div>
        <p className="text-sm text-slate-400 leading-relaxed">
          Sirf TeraBox links wali CSV/TXT bhi chalegi (ek line = ek URL, title ki zaroorat nahi) — import ke waqt
          title aur thumbnail automatic TeraBox page se aa jate hain. Title/link/thumbnail_url/size columns wali CSV
          ya JSON bhi support hai. Duplicate links (same TeraBox URL) skip ho jate hain.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-sm font-medium rounded-xl px-4 py-2.5 cursor-pointer">
            <Upload className="w-4 h-4" /> File choose karo
            <input type="file" accept=".csv,.txt,.json,text/csv,application/json" onChange={onFile} className="hidden" />
          </label>
          <button
            onClick={() => downloadSample(SAMPLE_CSV, "terabox-sample.csv", "text/csv")}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 border border-slate-700 rounded-lg px-3 py-2 hover:text-slate-200 hover:border-slate-500"
          >
            <Download className="w-3.5 h-3.5" /> Sample CSV
          </button>
          <button
            onClick={() => downloadSample(SAMPLE_JSON, "terabox-sample.json", "application/json")}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 border border-slate-700 rounded-lg px-3 py-2 hover:text-slate-200 hover:border-slate-500"
          >
            <Download className="w-3.5 h-3.5" /> Sample JSON
          </button>
          {fileName && <span className="text-xs text-slate-500 truncate max-w-[14rem]">{fileName}</span>}
        </div>
        <p className="text-[11px] text-slate-600">
          Bade file ko 300-300 records ke batch me server par bheja jata hai — progress niche dikhega. Window band mat karo jab tak 100% na ho.
        </p>
      </div>

      {rows.length > 0 && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Preview</h3>
            <p className="text-[11px] text-slate-500">{rows.length.toLocaleString("en-IN")} valid records</p>
          </div>

          <div className="space-y-1.5">
            {rows.slice(0, 5).map((r, i) => (
              <div key={i} className="text-[11px] font-mono text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 truncate">
                {r.title || r.link}
              </div>
            ))}
            {rows.length > 5 && <p className="text-[11px] text-slate-600">+{rows.length - 5} aur records…</p>}
          </div>

          {importing && (
            <div className="space-y-1.5">
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-400 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-[11px] text-slate-500">{phase ? `${phase} ` : ""}{progress}% complete</p>
            </div>
          )}

          <button
            onClick={start}
            disabled={importing}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-sm font-medium rounded-xl px-5 py-2.5 disabled:opacity-50"
          >
            {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {importing ? "Import ho raha hai…" : "Import confirm karo"}
          </button>

          {result && result.error && (
            <p className="text-sm text-rose-400 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> {result.error}</p>
          )}
          {result && !result.error && (
            <p className="text-sm text-emerald-400 flex items-start gap-1.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                {result.inserted.toLocaleString("en-IN")} records save ho gaye
                {result.duplicate ? ` · ${result.duplicate.toLocaleString("en-IN")} duplicate skip` : ""}
                {result.skipped ? ` · ${result.skipped.toLocaleString("en-IN")} invalid skip` : ""}.
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}