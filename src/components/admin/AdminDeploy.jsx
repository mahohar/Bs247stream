import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { appParams } from "@/lib/app-params";
import {
  Rocket, Loader2, Copy, Check, RefreshCw, ShieldCheck, AlertTriangle,
  Eye, EyeOff, PlugZap, KeyRound, ExternalLink,
} from "lucide-react";

const inputCls =
  "w-full bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-sky-500/60";

function CopyRow({ label, value, suffix }) {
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
        <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">
          {label} {suffix && <span className="normal-case text-slate-600">· {suffix}</span>}
        </p>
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
  const [conn, setConn] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setForm((f) => ({ ...f, backend_url: f.backend_url || appParams.appBaseUrl || "" }));
    (async () => {
      try {
        const page = await base44.entities.DeployConfig.filter({ singleton: true }, { limit: 1 });
        const rec = (page.items || [])[0];
        if (rec) {
          setId(rec.id);
          setForm({
            site_url: rec.site_url || "",
            backend_url: rec.backend_url || appParams.appBaseUrl || "",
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

  // Client → backend connection test: jo bhi site kar rahi hai, wahi call yahan se
  const testConnection = async () => {
    setBusy(true);
    setConn(null);
    const started = Date.now();
    try {
      const res = await base44.functions.invoke("siteInfo", {});
      setConn({
        ok: true,
        ms: Date.now() - started,
        detail: `App ${appParams.appId} se juda — ${(res.data && (res.data.site_name || res.data.app_name)) || "backend"} ne jawab diya.`,
      });
    } catch (e) {
      setConn({
        ok: false,
        ms: Date.now() - started,
        detail: e?.response?.data?.error || e?.message || "Connection failed",
      });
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

  const envAppId = appParams.fromEnv?.appId;
  const envBaseUrl = appParams.fromEnv?.appBaseUrl;

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
          <PlugZap className="w-4 h-4 shrink-0 text-sky-400" /> This build is connected to
        </h2>
        <div className="grid gap-2">
          <CopyRow label="App ID" value={appParams.appId} suffix={envAppId ? "from Vercel env" : "built-in default"} />
          <CopyRow label="Backend URL" value={appParams.appBaseUrl} suffix={envBaseUrl ? "from Vercel env" : "built-in default"} />
          <CopyRow label="Functions version" value={appParams.functionsVersion || "prod"} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={testConnection}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PlugZap className="h-3.5 w-3.5" />} Test connection
          </button>
          {conn && (
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] ${
                conn.ok ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {conn.ok ? <ShieldCheck className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
              {conn.ok ? `Connected in ${conn.ms}ms` : `Failed — ${conn.detail}`}
            </span>
          )}
        </div>
        <p className="text-[11px] leading-relaxed text-slate-500">
          Site apni app pehchaan built-in default se leti hai, isliye Vercel par koi env variable zaruri nahi.
          Env set karna sirf tab chahiye jab aap doosre backend par shift karo — set karne par wahi value
          built-in se pehle use hoti hai.
        </p>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
          <Rocket className="w-4 h-4 shrink-0 text-sky-400" /> Deployment
        </h2>
        <p className="text-xs text-slate-500">
          Site static app hai — Vercel sirf pages serve karta hai, database aur saare functions isi app ke
          backend par chalte hain. Isliye dono jagah (Base44 URL aur Vercel domain) same data aur same
          admin panel chalta hai. Admin panel Vercel par <code className="text-slate-300">/admin</code> par
          khulta hai — apne Base44 account se login karna hoga.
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
            Normal deploy ke liye zaruri nahi — app apne database par chalti hai. Sirf aapke reference ke
            liye, admin-only.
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
        <h3 className="text-sm font-semibold">Vercel environment variables (optional)</h3>
        <CopyRow label="VITE_BASE44_APP_ID" value={appParams.appId} />
        <CopyRow label="VITE_BASE44_APP_BASE_URL" value={form.backend_url || appParams.appBaseUrl} />
        <CopyRow label="VITE_BASE44_FUNCTIONS_VERSION" value="prod" />
        <p className="text-[11px] text-slate-500">
          Build command <code className="text-slate-300">npm run build</code>, output{" "}
          <code className="text-slate-300">dist</code>. <code>vercel.json</code> already in repo. Full steps:{" "}
          <code>DEPLOY-VERCEL.md</code>.
        </p>
        <a
          href="https://vercel.com/new"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-400"
        >
          Open Vercel <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4">
        <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
        <p className="text-[11px] leading-relaxed text-sky-200/80">
          TMDB key aur baaki API keys <strong>API Keys</strong> tab me set karo — database me save hoti hain,
          isliye Vercel par redeploy kiye bina turant chalti hain. Bot token Setup tab me, bridge key Bridge
          tab me.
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
                  {c.detail}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}