import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Upload, Loader2, CheckCircle2, AlertTriangle, Download, FileJson, Database } from "lucide-react";
import { parseTeraBoxFile } from "@/lib/teraboxData";
import AdminTitleFix from "@/components/admin/AdminTitleFix";
import AdminTitleRepair from "@/components/admin/AdminTitleRepair";
import { enrichRows } from "@/lib/teraboxMeta";

const BATCH = 500;
const PARALLEL = 4;
const ENRICH_LIMIT = 300;
const MIN_GAP = 1400;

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
  const [done, setDone] = useState(0);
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
    setDone(0);
    let inserted = 0;
    let duplicate = 0;
    let skipped = 0;
    let failed = 0;
    const startedAt = Date.now();

    try {
      let prepared = rows;
      const missing = rows.filter((r) => !r.title || !r.thumbnail_url).length;
      const fastMode = missing > ENRICH_LIMIT;

      if (missing && !fastMode) {
        setPhase(`Title aur thumbnail la rahe hain (0/${missing})…`);
        prepared = await enrichRows(rows, (doneCount, totalCount) => {
          setPhase(`Title aur thumbnail la rahe hain (${doneCount}/${totalCount})…`);
          setProgress(Math.round((doneCount / totalCount) * 20));
        });
        setRows(prepared);
      }

      const batches = [];
      for (let i = 0; i < prepared.length; i += BATCH) batches.push(prepared.slice(i, i + BATCH));

      let next = 0;
      let doneRows = 0;
      let lastStart = 0;

      // server write limit ko cross na karne ke liye batches ko thoda gap se bhejte hain
      const gate = async () => {
        const now = Date.now();
        const wait = Math.max(0, lastStart + MIN_GAP - now);
        lastStart = Math.max(now, lastStart + MIN_GAP);
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      };

      const worker = async () => {
        while (next < batches.length) {
          const batch = batches[next];
          next += 1;
          await gate();
          setPhase(`Records save ho rahe hain (500-500 ke batch, ek saath ${PARALLEL} batch)…`);
          for (let attempt = 0; attempt < 3; attempt += 1) {
            try {
              const res = await base44.functions.invoke("teraboxImport", { items: batch });
              const data = res.data || {};
              if (data.error) throw new Error(data.error);
              inserted += data.inserted || 0;
              duplicate += data.duplicate || 0;
              skipped += data.skipped || 0;
              break;
            } catch {
              if (attempt === 2) failed += batch.length;
              else await new Promise((resolve) => setTimeout(resolve, 8000));
            }
          }
          doneRows += batch.length;
          setDone(doneRows);
          setProgress(Math.max(1, Math.round((doneRows / prepared.length) * 100)));
        }
      };

      await Promise.all(Array.from({ length: Math.min(PARALLEL, batches.length) }, () => worker()));

      setResult({
        inserted,
        duplicate,
        skipped,
        failed,
        total: prepared.length,
        fastMode,
        minutes: Math.max(1, Math.round((Date.now() - startedAt) / 60000)),
      });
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
          Sirf TeraBox links wali CSV/TXT bhi chalegi (ek line = ek URL, title ki zaroorat nahi). Chhoti list (300 tak)
          me title aur thumbnail automatic TeraBox page se aa jate hain; badi list me link se hi title ban jata hai.
          Title/link/thumbnail_url/size columns wali CSV ya JSON bhi support hai. Duplicate links skip ho jate hain.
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
        <p className="text-[11px] text-slate-600 leading-relaxed">
          500-500 records ka batch, 4 batch ek saath = ~22,000 records/minute (server ki write limit ki wajah se isse tez
          possible nahi). 12 lakh links = takriban 45-60 minute. Tab khula rakho; agar beech me ruk jaye to wahi file
          dobara import kar do — duplicate links skip ho jate hain aur sirf bache hue add hote hain. 300 se zyada links
          par title/thumbnail fetch automatic band rehta hai (fast mode), warna 12 lakh ke liye mahine lag jayenge.
        </p>
      </div>

      <AdminTitleRepair />

      <AdminTitleFix />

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
              <p className="text-[11px] text-slate-500">
                {done.toLocaleString("en-IN")} / {rows.length.toLocaleString("en-IN")} records · {progress}%
              </p>
              <p className="text-[11px] text-slate-600">{phase}</p>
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
                {result.inserted.toLocaleString("en-IN")} records save ho gaye ({result.minutes} min)
                {result.duplicate ? ` · ${result.duplicate.toLocaleString("en-IN")} duplicate skip` : ""}
                {result.skipped ? ` · ${result.skipped.toLocaleString("en-IN")} invalid skip` : ""}
                {result.failed ? ` · ${result.failed.toLocaleString("en-IN")} fail (same file dobara import karo, sirf bache hue add honge)` : ""}.
                {result.fastMode ? " Fast mode: title link se banaya gaya, thumbnail nahi lagaya." : ""}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}