import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Upload, Loader2, CheckCircle2, AlertTriangle, Download, FileText } from "lucide-react";

const FIELDS = ["file_name", "chat_id", "message_id", "media_type"];

function splitCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader = header.includes("file_name");
  const cols = hasHeader ? header : FIELDS;
  return (hasHeader ? lines.slice(1) : lines).map((line) => {
    const cells = splitCsvLine(line);
    const row = {};
    cols.forEach((c, i) => { row[c] = cells[i]; });
    return row;
  });
}

function normalizeRows(rows) {
  return rows.map((r) => ({
    file_name: String(r.file_name || r.name || "").trim(),
    chat_id: String(r.chat_id || r.channel_id || "").trim(),
    message_id: Number(r.message_id || r.id || 0),
    media_type: String(r.media_type || "document").slice(0, 50),
  })).filter((r) => r.file_name && r.chat_id && r.message_id > 0);
}

export default function AdminImportFiles() {
  const [rows, setRows] = useState([]);
  const [skipped, setSkipped] = useState(0);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setResult(null);
    setProgress(0);
    setFileName(file.name);
    try {
      const text = await file.text();
      let parsed = [];
      if (file.name.toLowerCase().endsWith(".json")) {
        const data = JSON.parse(text);
        parsed = Array.isArray(data) ? data : (Array.isArray(data.files) ? data.files : []);
        parsed = normalizeRows(parsed);
        setSkipped(0);
      } else {
        const raw = parseCsv(text);
        parsed = normalizeRows(raw);
        setSkipped(raw.length - parsed.length);
      }
      setRows(parsed);
    } catch (err) {
      setRows([]);
      setResult({ error: "File padhi nahi ja saki — CSV ya JSON check karo." });
    }
  };

  const start = async () => {
    if (!rows.length) return;
    setImporting(true);
    setResult(null);
    setProgress(0);
    try {
      const info = await base44.functions.invoke("setupBot", {});
      const key = info.data && info.data.import_key;
      if (!key) throw new Error("Import key nahi mili — Setup tab check karo.");
      let inserted = 0;
      const BATCH = 400;
      for (let i = 0; i < rows.length; i += BATCH) {
        const batch = rows.slice(i, i + BATCH);
        const res = await base44.functions.invoke("bulkImport", { key, files: batch });
        if (res.data.error) throw new Error(res.data.error);
        inserted += res.data.inserted || 0;
        setProgress(Math.round(((i + batch.length) / rows.length) * 100));
      }
      setResult({ inserted, total: rows.length });
    } catch (e) {
      setResult({ error: e?.response?.data?.error || e.message || "Import fail hua." });
    }
    setImporting(false);
  };

  const downloadSample = () => {
    const sample = "file_name,chat_id,message_id,media_type\nmovie 1080p hindi.mkv,-1001234567890,4521,video\nseries s01e01.mp4,-1001234567890,4522,video";
    const url = URL.createObjectURL(new Blob([sample], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "import-sample.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base"><Upload className="w-4 h-4 shrink-0 text-sky-400" /> Import Files (CSV / JSON)</h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Export ki hui list upload karo — records pehle preview honge, phir confirm karne par index me add honge.
          Har row me <span className="text-sky-300 font-mono text-xs">file_name</span>, <span className="text-sky-300 font-mono text-xs">chat_id</span> aur <span className="text-sky-300 font-mono text-xs">message_id</span> zaroori hai.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-sm font-medium rounded-xl px-4 py-2.5 cursor-pointer">
            <FileText className="w-4 h-4" /> File choose karo
            <input type="file" accept=".csv,.json" onChange={onFile} className="hidden" />
          </label>
          <button
            onClick={downloadSample}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 border border-slate-700 rounded-lg px-3 py-2 hover:text-slate-200 hover:border-slate-500"
          >
            <Download className="w-3.5 h-3.5" /> Sample CSV
          </button>
          {fileName && <span className="text-xs text-slate-500 truncate max-w-[14rem]">{fileName}</span>}
        </div>
        <p className="text-[11px] text-slate-600">
          Telegram channel ki purani history bot se seedhe nahi padhi ja sakti — uske liye <b>Telethon Script</b> tab ka script chalao. Ye upload un exports ke liye hai jo aapke paas list/CSV me hain.
        </p>
      </div>

      {rows.length > 0 && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Preview</h3>
            <p className="text-[11px] text-slate-500">
              {rows.length.toLocaleString("en-IN")} valid rows{skipped ? ` · ${skipped} skip (adhoori info)` : ""}
            </p>
          </div>

          <div className="space-y-1.5">
            {rows.slice(0, 5).map((r, i) => (
              <div key={i} className="text-[11px] font-mono text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 truncate">
                {r.file_name} · {r.chat_id} · #{r.message_id}
              </div>
            ))}
            {rows.length > 5 && <p className="text-[11px] text-slate-600">+{rows.length - 5} aur records…</p>}
          </div>

          {importing && (
            <div className="space-y-1.5">
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-400 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-[11px] text-slate-500">{progress}% complete</p>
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
            <p className="text-sm text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> {result.inserted.toLocaleString("en-IN")} files index ho gayi
              {result.total > result.inserted ? ` (${result.total - result.inserted} pehle se thi)` : ""}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}