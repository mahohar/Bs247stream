import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { parseChatExport } from "@/lib/chatExport";
import { FileJson, Loader2, Upload, CheckCircle2, AlertTriangle } from "lucide-react";

const BATCH = 400;

export default function AdminChatExport() {
  const [raw, setRaw] = useState(null);
  const [rows, setRows] = useState([]);
  const [chats, setChats] = useState([]);
  const [skipped, setSkipped] = useState(0);
  const [override, setOverride] = useState("");
  const [fileName, setFileName] = useState("");
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);

  const apply = (data, chatOverride) => {
    const parsed = parseChatExport(data, chatOverride);
    setRows(parsed.rows);
    setChats(parsed.chats);
    setSkipped(parsed.skipped);
  };

  const onFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setResult(null);
    setProgress(0);
    setFileName(file.name);
    setReading(true);
    try {
      const data = JSON.parse(await file.text());
      setRaw(data);
      setOverride("");
      apply(data, "");
    } catch (err) {
      setRaw(null);
      setRows([]);
      setChats([]);
      setResult({ error: "Ye JSON padhi nahi ja saki — Telegram ka 'result.json' file choose karo." });
    }
    setReading(false);
  };

  const onOverride = (value) => {
    setOverride(value);
    if (raw) {
      setResult(null);
      apply(raw, value);
    }
  };

  const start = async () => {
    if (!rows.length) return;
    setImporting(true);
    setResult(null);
    setProgress(0);
    let inserted = 0;
    try {
      const info = await base44.functions.invoke("setupBot", {});
      const key = info.data && info.data.import_key;
      if (!key) throw new Error("Import key nahi mili — Setup tab se bot save karo.");
      for (let i = 0; i < rows.length; i += BATCH) {
        const batch = rows.slice(i, i + BATCH);
        const res = await base44.functions.invoke("bulkImport", { key, files: batch });
        if (res.data && res.data.error) throw new Error(res.data.error);
        inserted += (res.data && res.data.inserted) || 0;
        setProgress(Math.round(((i + batch.length) / rows.length) * 100));
      }
      setResult({ inserted, total: rows.length });
    } catch (err) {
      setResult({ error: (err && err.message) || "Import fail hua.", inserted, total: rows.length });
    }
    setImporting(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
          <FileJson className="w-4 h-4 shrink-0 text-sky-400" /> Chat Export (JSON) se purani files
        </h2>
        <p className="text-sm text-slate-400 leading-relaxed">
          Telegram Desktop me channel par right-click → <b>Export chat history</b> → format <b>JSON</b> chuno.
          Jo <span className="text-sky-300 font-mono text-xs">result.json</span> mile, wo yahan upload karo —
          uski saari video/document files ek saath index ho jayengi aur search me aane lagengi.
          Purani files pehle se index hain to duplicate nahi hongi.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-sm font-medium rounded-xl px-4 py-2.5 cursor-pointer">
            {reading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileJson className="w-4 h-4" />}
            {reading ? "File padh raha hoon…" : "JSON file choose karo"}
            <input type="file" accept=".json" onChange={onFile} className="hidden" />
          </label>
          {fileName && <span className="text-xs text-slate-500 truncate max-w-[14rem]">{fileName}</span>}
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] text-slate-500">Chat ID (sirf tab bharo jab auto-detect galat ho)</label>
          <input
            value={override}
            onChange={(e) => onOverride(e.target.value)}
            placeholder="-1001234567890"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {rows.length > 0 && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Preview</h3>
            <p className="text-[11px] text-slate-500">
              {rows.length.toLocaleString("en-IN")} files mili{skipped ? ` · ${skipped} skip` : ""}
            </p>
          </div>

          <div className="space-y-1.5">
            {chats.map((c, i) => (
              <div key={i} className="text-[11px] bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 truncate">
                <span className="text-slate-300">{c.title}</span>
                <span className="text-slate-600"> · {c.chat_id} · {c.count.toLocaleString("en-IN")} files</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            {rows.slice(0, 4).map((r, i) => (
              <div key={i} className="text-[11px] font-mono text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg px-3 py-2 truncate">
                {r.file_name} · #{r.message_id}
              </div>
            ))}
            {rows.length > 4 && <p className="text-[11px] text-slate-600">+{rows.length - 4} aur…</p>}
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
            {importing ? "Index ho raha hai…" : "Index karo"}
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