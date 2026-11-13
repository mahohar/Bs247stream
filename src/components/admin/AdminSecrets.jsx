import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { KeyRound, Loader2, Save, Trash2, Plus, Eye, EyeOff, Check, ShieldCheck } from "lucide-react";

const PRESETS = [
  {
    name: "TMDB_API_KEY",
    label: "TMDB API key",
    hint: "Movies, series, posters and search. Free key from themoviedb.org → Settings → API.",
  },
];

const inputCls =
  "w-full bg-slate-950/70 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-sky-500/60";

const mask = (v) => {
  if (!v) return "";
  if (v.length <= 6) return "••••••";
  return `••••••${v.slice(-4)}`;
};

export default function AdminSecrets() {
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [show, setShow] = useState({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [newName, setNewName] = useState("");
  const [newValue, setNewValue] = useState("");

  const load = async () => {
    const page = await base44.entities.AppSecret.list({ limit: 100 });
    setRows(page.items || page || []);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const byName = (name) => rows.find((r) => (r.name || "").toUpperCase() === name.toUpperCase());

  const save = async (name, rawValue) => {
    const key = (name || "").trim().toUpperCase();
    const value = (rawValue ?? drafts[key] ?? "").trim();
    if (!key) return;
    if (!value) {
      setMessage("Value khali hai — key paste karo.");
      return;
    }
    setBusy(key);
    setMessage("");
    try {
      const existing = byName(key);
      if (existing) await base44.entities.AppSecret.update(existing.id, { value, updated_note: new Date().toISOString() });
      else await base44.entities.AppSecret.create({ name: key, value });
      setDrafts((d) => ({ ...d, [key]: "" }));
      setNewName("");
      setNewValue("");
      await load();
      setMessage(`${key} saved. Site par turant live hai — koi redeploy nahi chahiye.`);
    } catch (e) {
      setMessage("Save nahi hua. Dobara try karo.");
    }
    setBusy("");
  };

  const remove = async (row) => {
    if (!window.confirm(`${row.name} delete karna hai?`)) return;
    setBusy(row.name);
    try {
      await base44.entities.AppSecret.delete(row.id);
      await load();
      setMessage(`${row.name} deleted.`);
    } catch (e) {
      setMessage("Delete nahi hua.");
    }
    setBusy("");
  };

  const extras = rows.filter((r) => !PRESETS.some((p) => p.name === r.name));

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
          <KeyRound className="w-4 h-4 shrink-0 text-sky-400" /> API Keys
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Yahan key paste karo — backend functions pehle server env check karte hain, phir yahan saved value.
          Value admin-only hai, database me rehti hai, aur badalne par redeploy nahi karna padta. Key env me
          already ho to "Not saved here" dikhega par site chalti rahegi — confirmed status Deployment tab ke
          health check me milta hai.
        </p>
        {message && <p className="mt-2 text-xs text-emerald-400">{message}</p>}
      </div>

      {PRESETS.map((p) => {
        const row = byName(p.name);
        const visible = show[p.name];
        return (
          <div key={p.name} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{p.label}</p>
                <code className="text-[11px] text-slate-500">{p.name}</code>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{p.hint}</p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                  row && row.value
                    ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border border-amber-500/30 bg-amber-500/10 text-amber-300"
                }`}
              >
                {row && row.value ? "Set" : "Not saved here"}
              </span>
            </div>

            {row && row.value && (
              <p className="flex items-center gap-2 text-[11px] text-slate-400">
                Current: <code className="text-slate-300">{visible ? row.value : mask(row.value)}</code>
                <button
                  type="button"
                  onClick={() => setShow((s) => ({ ...s, [p.name]: !s[p.name] }))}
                  className="text-slate-500 hover:text-sky-300"
                  aria-label="Show value"
                >
                  {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={drafts[p.name] || ""}
                onChange={(e) => setDrafts((d) => ({ ...d, [p.name]: e.target.value }))}
                placeholder={row ? "Naya value paste karo (replace)" : "Value paste karo"}
                className={`${inputCls} min-w-0 flex-1`}
              />
              <button
                onClick={() => save(p.name, drafts[p.name])}
                disabled={busy === p.name}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60"
              >
                {busy === p.name ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
              </button>
              {row && (
                <button
                  onClick={() => remove(row)}
                  disabled={busy === p.name}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 px-3 py-2.5 text-xs font-semibold text-rose-300 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Plus className="w-4 h-4 text-sky-400" /> Apni key add karo
        </h3>
        <p className="text-[11px] text-slate-500">
          Koi bhi extra key (name exactly wahi jo code me padha jata hai, e.g. <code>STRIPE_SECRET_KEY</code>).
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value.toUpperCase().replace(/\s+/g, "_"))}
            placeholder="KEY_NAME"
            className={`${inputCls} w-40 font-mono`}
          />
          <input
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="value"
            autoComplete="off"
            className={`${inputCls} min-w-0 flex-1`}
          />
          <button
            onClick={() => save(newName, newValue)}
            disabled={!newName.trim() || !newValue.trim() || busy === newName}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            {busy === newName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Save
          </button>
        </div>

        {extras.length > 0 && (
          <div className="divide-y divide-slate-800 pt-1">
            {extras.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <code className="text-[11px] text-slate-300">{r.name}</code>
                  <p className="text-[10px] text-slate-500">
                    {show[r.name] ? r.value : mask(r.value)}
                  </p>
                </div>
                <button
                  onClick={() => remove(r)}
                  disabled={busy === r.name}
                  className="shrink-0 text-slate-500 hover:text-rose-400"
                  aria-label={`Delete ${r.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <p className="text-[11px] leading-relaxed text-emerald-200/80">
          Bot token, import key aur bridge key apne tabs me hain (Setup / Bridge). Ye page sirf wahi keys
          dikhata hai jo functions direct padhte hain — site aur bot dono jagah same value chalti hai.
        </p>
      </div>
    </div>
  );
}