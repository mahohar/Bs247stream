import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Rocket, Loader2, Copy, Check, RefreshCw, ShieldCheck, AlertTriangle, Eye, EyeOff } from "lucide-react";

const inputCls =
  "w-full bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-sky-500/60";

function CopyRow({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (e) {}
  };
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">{label}</p>
        <code className="mt-0.5 block break-all text-[11px] text-slate-300">{value || "—"}</code>
      </div>
      <button
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-700 text-slate-400 hover:text-sky-300"
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

export default function AdminDeploy() {
  const [form, setForm] = useState({ site_url: "", backend_url: "", database_url: "", notes: "" });
  const [id, setId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showDb, setShowDb] = useState(false);
  const [report, setReport] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.DeployConfig.filter({ singleton: true }, { limit: 1 });
        const rec = (page.items || [])[0];
        if (rec) {
          setId(rec.id);
          setForm({
            site_url: rec.site_url || "",
            backend_url: rec.backend_url || "",
            database_url: rec.database_url || "",
            notes: rec.notes || "",
          });
        }
      } catch (e) {}
    })();
  }, []);

  const save = async () => {
    setBusy(true);
    setMessage("");
    try {
      const payload = { singleton: true, ...form };
      if (id) await base44.entities.DeployConfig.update(id, payload);
      else {
        const rec = await base44.entities.DeployConfig.create(payload);
        setId(rec.id);
      }
      setMessage("Saved.");
    } catch (e) {
      setMessage("Could not save. Please try again.");
    }
    setBusy(false);
  };

  const runCheck = async () => {
    setBusy(true);
    setMessage("");
    try {
      const res = await base44.functions.invoke("deployCheck", {});
      setReport(res.data || null);
      if (id) {
        await base44.entities.DeployConfig.update(id, { last_check_at: new Date().toISOString() }).catch(() => {});
      }
    } catch (e) {
      setMessage("Health check failed to run.");
    }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
          <Rocket className="w-4 h-4 shrink-0 text-sky-400" /> Deployment
        </h2>
        <p className="text-xs text-slate-500">
          The site is a static app and can run on Vercel. Paste your URLs here so the deploy block below is
          ready to copy, then run the health check after every deploy.
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">Public site URL (Vercel)</label>
            <input
              value={form.site_url}
              onChange={(e) => setForm({ ...form, site_url: e.target.value })}
              placeholder="https://your-app.vercel.app"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">Backend / API URL</label>
            <input
              value={form.backend_url}
              onChange={(e) => setForm({ ...form, backend_url: e.target.value })}
              placeholder="https://telefilter.base44.app"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-500 mb-1.5 block">
            Database URL (optional — only if you move to your own Postgres)
          </label>
          <div className="flex items-center gap-2">
            <input
              type={showDb ? "text" : "password"}
              value={form.database_url}
              onChange={(e) => setForm({ ...form, database_url: e.target.value })}
              placeholder="postgres://user:pass@host/db"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => setShowDb((v) => !v)}
              aria-label="Show database URL"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-800 text-slate-400"
            >
              {showDb ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] text-slate-600 mt-1">
            The site already stores data in the app database, so this is not needed for a normal deploy. It is
            kept admin-only and shown only here, for your own Vercel environment variables.
          </p>
        </div>

        <div>
          <label className="text-xs text-slate-500 mb-1.5 block">Notes</label>
          <input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="e.g. custom domain added 12 Nov"
            className={inputCls}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={save}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Save
          </button>
          <button
            onClick={runCheck}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Run health check
          </button>
        </div>
        {message && <p className="text-xs text-slate-400">{message}</p>}
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2">
        <h3 className="text-sm font-semibold">Vercel environment variables</h3>
        <CopyRow label="VITE_BASE44_APP_ID" value="copy from app settings → API" />
        <CopyRow label="VITE_BASE44_APP_BASE_URL" value={form.backend_url} />
        <CopyRow label="VITE_BASE44_FUNCTIONS_VERSION" value="prod" />
        <p className="text-[11px] text-slate-500">
          Build command <code className="text-slate-300">npm run build</code>, output{" "}
          <code className="text-slate-300">dist</code>. Full steps are in <code>DEPLOY-VERCEL.md</code>.
        </p>
      </div>

      {report && (
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Health check</h3>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                report.ok
                  ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              {report.ok ? <ShieldCheck className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {report.ok ? "All good" : "Needs attention"}
            </span>
          </div>
          <ul className="divide-y divide-slate-800">
            {(report.checks || []).map((c) => (
              <li key={c.label} className="flex items-start justify-between gap-3 py-2">
                <span className="text-xs text-slate-300">{c.label}</span>
                <span className={`text-right text-[11px] ${c.ok ? "text-emerald-400" : "text-rose-400"}`}>
                  {c.ok ? c.detail : c.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}