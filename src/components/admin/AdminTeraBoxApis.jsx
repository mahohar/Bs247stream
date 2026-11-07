import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Save, Trash2, Loader2, CheckCircle2, AlertTriangle, RotateCcw } from "lucide-react";
import { resetTeraApisCache } from "@/lib/teraApiSources";

const DEFAULTS = [
  { name: "TeraBox API 1", url: "https://terabox-api-free.bollywoodfry01.workers.dev/", param: "url" },
  { name: "TeraBox API 2", url: "https://terabox-api-free2.bollywoodfry01.workers.dev/", param: "url" },
  { name: "TeraBox API 3", url: "https://terabox-api-free3.bollywoodfry01.workers.dev/", param: "url" },
  { name: "TeraBox Paid API", url: "https://teraboxapipaid.bollywoodfry01.workers.dev/", param: "url" },
  { name: "Tbox ABF", url: "https://tbox-abf.pages.dev/", param: "link" },
  { name: "Samrat Download", url: "https://samratbdownload.krishnalucky193.workers.dev/", param: "url" },
  { name: "Samrat Era Download", url: "https://samrateradownload.smpost-tempmail.workers.dev/", param: "url" },
];

const INPUT = "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm outline-none focus:border-primary/50";

export default function AdminTeraBoxApis() {
  const [rows, setRows] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState(null);
  const [form, setForm] = useState({ name: "", url: "", param: "url" });

  const load = async () => {
    setLoading(true);
    try {
      const page = await base44.entities.TeraBoxApi.list({ sort: "order", limit: 50 });
      const items = (page.items || []).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setRows(items);
      setDrafts(Object.fromEntries(items.map((r) => [r.id, { ...r }])));
    } catch {
      setMsg({ type: "error", text: "API list load nahi hui. Page refresh karo." });
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const patch = (id, key, value) =>
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], [key]: value } }));

  const save = async (row) => {
    const draft = drafts[row.id];
    if (!draft?.name?.trim() || !draft?.url?.trim()) {
      setMsg({ type: "error", text: "Name aur URL dono zaroori hain." });
      return;
    }
    setBusy(row.id);
    try {
      await base44.entities.TeraBoxApi.update(row.id, {
        name: draft.name.trim(),
        url: draft.url.trim(),
        param: (draft.param || "url").trim(),
        order: Number(draft.order) || 0,
        enabled: draft.enabled !== false,
        notes: draft.notes || "",
      });
      resetTeraApisCache();
      setMsg({ type: "ok", text: "API save ho gayi." });
      await load();
    } catch {
      setMsg({ type: "error", text: "Save fail hua — dobara try karo." });
    }
    setBusy("");
  };

  const toggle = async (row) => {
    setBusy(row.id);
    try {
      await base44.entities.TeraBoxApi.update(row.id, { enabled: row.enabled === false });
      resetTeraApisCache();
      await load();
    } catch {
      setMsg({ type: "error", text: "Status change nahi hua." });
    }
    setBusy("");
  };

  const remove = async (row) => {
    if (!window.confirm(`"${row.name}" delete karni hai?`)) return;
    setBusy(row.id);
    try {
      await base44.entities.TeraBoxApi.delete(row.id);
      resetTeraApisCache();
      setMsg({ type: "ok", text: "API delete ho gayi." });
      await load();
    } catch {
      setMsg({ type: "error", text: "Delete fail hua." });
    }
    setBusy("");
  };

  const add = async () => {
    if (!form.name.trim() || !form.url.trim()) {
      setMsg({ type: "error", text: "Nayi API ke liye name aur URL bharo." });
      return;
    }
    setBusy("new");
    try {
      await base44.entities.TeraBoxApi.create({
        name: form.name.trim(),
        url: form.url.trim(),
        param: (form.param || "url").trim(),
        order: rows.length,
        enabled: true,
      });
      resetTeraApisCache();
      setForm({ name: "", url: "", param: "url" });
      setMsg({ type: "ok", text: "Nayi API add ho gayi." });
      await load();
    } catch {
      setMsg({ type: "error", text: "Add fail hua." });
    }
    setBusy("");
  };

  const restore = async () => {
    setBusy("restore");
    try {
      const missing = DEFAULTS.filter(
        (d) => !rows.some((r) => (r.url || "").trim().toLowerCase() === d.url.toLowerCase())
      );
      if (missing.length) {
        await base44.entities.TeraBoxApi.bulkCreate(
          missing.map((d, i) => ({ ...d, order: rows.length + i, enabled: true }))
        );
      }
      resetTeraApisCache();
      setMsg({ type: "ok", text: missing.length ? `${missing.length} default APIs wapas add ho gayi.` : "Saari default APIs pehle se maujood hain." });
      await load();
    } catch {
      setMsg({ type: "error", text: "Restore fail hua." });
    }
    setBusy("");
  };

  return (
    <div className="space-y-5">
      <div className="neon-panel p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Add a new TeraBox API</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Koi bhi API endpoint jo TeraBox link lekar JSON deta hai. Query param usually <b>url</b> hota hai, kuch APIs <b>link</b> maangti hain.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1.4fr_0.6fr_auto]">
          <input className={INPUT} placeholder="API name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className={INPUT} placeholder="https://my-api.workers.dev/" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <input className={INPUT} placeholder="url" value={form.param} onChange={(e) => setForm({ ...form, param: e.target.value })} />
          <button
            onClick={add}
            disabled={busy === "new"}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy === "new" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
          </button>
        </div>
      </div>

      {msg && (
        <p className={`flex items-center gap-2 rounded-xl border p-3 text-xs ${msg.type === "ok" ? "border-primary/30 bg-primary/10 text-primary" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>
          {msg.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />} {msg.text}
        </p>
      )}

      <div className="neon-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Integrated APIs {loading ? "" : `(${rows.length})`}</h2>
          <button onClick={restore} disabled={busy === "restore"} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/40 hover:text-primary disabled:opacity-60">
            {busy === "restore" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />} Restore defaults
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
        ) : rows.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-white/10 py-10 text-center text-xs text-muted-foreground">
            Koi API save nahi hai — built-in 7 APIs chal rahi hain. Upar se add karo ya defaults restore karo.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {rows.map((row, index) => {
              const draft = drafts[row.id] || row;
              return (
                <div key={row.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      API {index + 1}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggle(row)}
                        disabled={busy === row.id}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${row.enabled === false ? "border-white/10 text-muted-foreground" : "border-primary/40 bg-primary/10 text-primary"}`}
                      >
                        {row.enabled === false ? "Off" : "On"}
                      </button>
                      <button onClick={() => remove(row)} disabled={busy === row.id} className="rounded-full border border-destructive/30 p-1.5 text-destructive/80 hover:text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[1fr_1.6fr_0.5fr_0.4fr]">
                    <input className={INPUT} value={draft.name || ""} onChange={(e) => patch(row.id, "name", e.target.value)} placeholder="Name" />
                    <input className={INPUT} value={draft.url || ""} onChange={(e) => patch(row.id, "url", e.target.value)} placeholder="API URL" />
                    <input className={INPUT} value={draft.param || ""} onChange={(e) => patch(row.id, "param", e.target.value)} placeholder="url" />
                    <input className={INPUT} type="number" value={draft.order ?? 0} onChange={(e) => patch(row.id, "order", e.target.value)} placeholder="0" />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <input className={INPUT} value={draft.notes || ""} onChange={(e) => patch(row.id, "notes", e.target.value)} placeholder="Note (optional)" />
                    <button
                      onClick={() => save(row)}
                      disabled={busy === row.id}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary disabled:opacity-60"
                    >
                      {busy === row.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
          Order number se player ke "API 1, API 2…" ka sequence tay hota hai. Off karne par wo API player aur title/thumbnail fetching me use nahi hoti.
        </p>
      </div>
    </div>
  );
}