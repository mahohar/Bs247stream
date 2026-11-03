import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { parseChatExport } from "@/lib/chatExport";
import {
  fileFingerprint,
  getProgress,
  saveProgress,
  clearProgress,
  listIncomplete,
} from "@/lib/importProgress";
import { FileJson, Loader2, Upload, CheckCircle2, AlertTriangle, History, Play } from "lucide-react";

const BATCH = 400;

export default function AdminChatExport() {
  const [raw, setRaw] = useState(null);
  const [rows, setRows] = useState([]);
  const [chats, setChats] = useState([]);
  const [skipped, setSkipped] = useState(0);
  const [override, setOverride] = useState("");
  const [fileName, setFileName] = useState("");
  const [fingerprint, setFingerprint] = useState("");
  const [resumeAt, setResumeAt] = useState(0);
  const [savedJobs, setSavedJobs] = useState(() => listIncomplete());
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);

  const apply = (data, chatOverride) => {
    const parsed = parseChatExport(data, chatOverride);
    setRows(parsed.rows);
    setChats(parsed.chats);
    setSkipped(parsed.skipped);
    return parsed;
  };

  const onFile = async (e) => {
    const input = e.target;
    const file = input.files && input.files[0];
    if (!file) return;
    const fp = fileFingerprint(file);
    setResult(null);
    setProgress(0);
    setFileName(file.name);
    setFingerprint(fp);
    setReading(true);
    try {
      const data = JSON.parse(await file.text());
      setRaw(data);
      setOverride("");
      const parsed = apply(data, "");
      const saved = getProgress(fp);
      const startAt =
        saved && Number(saved.processed) > 0 && Number(saved.processed) < parsed.rows.length
          ? Number(saved.processed)
          : 0;
      setResumeAt(startAt);
      setProgress(parsed.rows.length ? Math.round((startAt / parsed.rows.length) * 100) : 0);
    } catch (err) {
      setRaw(null);
      setRows([]);
      setChats([]);
      setResumeAt(0);
      setResult({ error: "Ye JSON padhi nahi ja saki — Telegram ka 'result.json' file choose karo." });
    }
    setReading(false);
    input.value = "";
  };

  const onOverride = (value) => {
    setOverride(value);
    if (raw) {
      setResult(null);
      setResumeAt(0);
      setProgress(0);
      apply(raw, value);
    }
  };

  const start = async (fromIndex = 0) => {
    if (!rows.length) return;
    setImporting(true);
    setResult(null);
    const startAt = Math.max(0, Math.min(fromIndex, rows.length));
    setProgress(Math.round((startAt / rows.length) * 100));
    let inserted = 0;
    let processed = startAt;
    try {
      const info = await base44.functions.invoke("setupBot", {});
      const key = info.data && info.data.import_key;
      if (!key) throw new Error("Import key nahi mili — Setup tab se bot save karo.");

      const batches = [];
      for (let i = startAt; i < rows.length; i += BATCH) batches.push(rows.slice(i, i + BATCH));
      const doneFlags = new Array(batches.length).fill(false);

      // Sirf suru se lagataar khatam hui batches tak hi aage badhte hain,
      // warna resume par kuch files chhoot jayengi
      const sync = () => {
        let n = 0;
        while (n < doneFlags.length && doneFlags[n]) n += 1;
        processed = Math.min(rows.length, startAt + n * BATCH);
        setProgress(Math.round((processed / rows.length) * 100));
        saveProgress(fingerprint, { name: fileName, processed, total: rows.length });
      };

      let next = 0;
      let stopped = false;
      let lastError = null;
      const workers = Math.max(1, Math.min(speed, batches.length));

      const worker = async () => {
        while (next < batches.length && !stopped) {
          const index = next;
          next += 1;
          const batch = batches[index];
          let ok = false;
          for (let attempt = 0; attempt < 3 && !stopped; attempt += 1) {
            try {
              const res = await base44.functions.invoke("bulkImport", { key, files: batch });
              if (res.data && res.data.error) throw new Error(res.data.error);
              inserted += (res.data && res.data.inserted) || 0;
              ok = true;
              break;
            } catch (err) {
              lastError = err;
              if (attempt < 2) await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
            }
          }
          if (ok) {
            doneFlags[index] = true;
            sync();
          } else {
            stopped = true;
          }
        }
      };

      await Promise.all(Array.from({ length: workers }, () => worker()));
      if (stopped && lastError) throw lastError;
      sync();
      clearProgress(fingerprint);
      setResumeAt(0);
      setSavedJobs(listIncomplete());
      setResult({ inserted, total: rows.length });
    } catch (err) {
      setResumeAt(processed);
      saveProgress(fingerprint, { name: fileName, processed, total: rows.length });
      setSavedJobs(listIncomplete());
      setResult({
        error: (err && err.message) || "Import fail hua.",
        inserted,
        total: rows.length,
      });
    }
    setImporting(false);
  };

  const remaining = Math.max(0, rows.length - resumeAt);
  const showResume = resumeAt > 0 && !importing;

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
          Purani files pehle se index hain to duplicate nahi hongi. Import beech me ruk jaye to wahi file
          dobara choose karo — jahan se ruka tha wahin se aage chalega.
        </p>

        {savedJobs.length > 0 && !fileName && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2.5 space-y-1">
            <p className="text-[11px] text-amber-300 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Adhura import mila
            </p>
            {savedJobs.slice(0, 3).map((j) => (
              <p key={j.fingerprint} className="text-[11px] text-amber-200/70 truncate">
                {j.name} · {Number(j.processed).toLocaleString("en-IN")}/{Number(j.total).toLocaleString("en-IN")} files
                — wahi file dobara choose karo
              </p>
            ))}
          </div>
        )}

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

          {(importing || resumeAt > 0) && (
            <div className="space-y-1.5">
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-sky-400 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-[11px] text-slate-500">
                {progress}% complete · {speed}x
                {resumeAt > 0 && !importing
                  ? ` · ${resumeAt.toLocaleString("en-IN")} files ho chuki, ${remaining.toLocaleString("en-IN")} bachi`
                  : ""}
              </p>
            </div>
          )}

          {showResume && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2.5">
              <p className="text-[11px] text-amber-200/80 leading-relaxed">
                Isi file ka import pehle adhura chhoot gaya tha — {resumeAt.toLocaleString("en-IN")} /{" "}
                {rows.length.toLocaleString("en-IN")} files index hui thi. Continue karne par sirf bachi{" "}
                {remaining.toLocaleString("en-IN")} files index hongi.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-500">Speed</span>
            {[1, 2, 3, 4].map((s) => (
              <button
                key={s}
                onClick={() => setSpeed(s)}
                disabled={importing}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium disabled:opacity-50 ${
                  speed === s ? "border-sky-400 bg-sky-500 text-white" : "border-slate-700 text-slate-400 hover:text-slate-200"
                }`}
              >
                {s}x
              </button>
            ))}
            <span className="text-[11px] text-slate-600">4x sabse tez — server limit ke andar rehta hai</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => start(showResume ? resumeAt : 0)}
              disabled={importing}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-sm font-medium rounded-xl px-5 py-2.5 disabled:opacity-50"
            >
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : showResume ? <Play className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
              {importing
                ? "Index ho raha hai…"
                : showResume
                ? `Wahi se continue karo (${remaining.toLocaleString("en-IN")} bachi)`
                : "Index karo"}
            </button>
            {showResume && (
              <button
                onClick={() => start(0)}
                className="inline-flex items-center gap-2 bg-slate-800 text-slate-300 text-sm font-medium rounded-xl px-4 py-2.5 hover:bg-slate-700"
              >
                Shuru se karo
              </button>
            )}
          </div>

          {result && result.error && (
            <div className="space-y-1">
              <p className="text-sm text-rose-400 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 shrink-0" /> {result.error}</p>
              {resumeAt > 0 && (
                <p className="text-[11px] text-slate-500">
                  Jo files index ho gayi wo save hain — upar wale button se wahi se aage badho.
                </p>
              )}
            </div>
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