import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Save, ShieldCheck, Radio, Scissors, Trash2 } from "lucide-react";

const inputCls = "w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500/60";

function Toggle({ on, onClick, label, hint }) {
  return (
    <label className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3.5 gap-3 cursor-pointer">
      <span className="text-sm min-w-0">
        {label}
        <span className="block text-[11px] text-slate-500">{hint}</span>
      </span>
      <button
        type="button"
        onClick={onClick}
        className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${on ? "bg-sky-500" : "bg-slate-700"}`}
      >
        <span className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform" style={{ transform: on ? "translateX(20px)" : "translateX(0)" }} />
      </button>
    </label>
  );
}

export default function AdminBotControls() {
  const [form, setForm] = useState(null);
  const [queue, setQueue] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await base44.functions.invoke("setupBot", {});
        setForm({
          filter_enabled: res.data.filter_enabled !== false,
          admins: (res.data.admins || []).join(", "),
          log_channel: res.data.log_channel || "",
          shortener_enabled: !!res.data.shortener_enabled,
          shortener_site: res.data.shortener_site || "",
          shortener_api: res.data.shortener_api_set ? "••••••••" : "",
        });
        const stats = await base44.functions.invoke("adminStats", {});
        setQueue({
          pending: stats.data.delete_queue || 0,
          failed: stats.data.delete_failed || 0,
          deleted: stats.data.delete_done || 0,
          banned: stats.data.banned_users || 0,
        });
      } catch (e) {
        setMessage({ ok: false, text: "Could not load the controls." });
      }
    })();
  }, []);

  if (!form) {
    return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-sky-400" /></div>;
  }

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await base44.functions.invoke("saveSettings", {
        ...form,
        admins: String(form.admins || "").split(/[\s,]+/).filter(Boolean),
      });
      setMessage({ ok: true, text: "Bot controls save ho gaye." });
    } catch (e) {
      setMessage({ ok: false, text: "Save failed — please try again." });
    }
    setSaving(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Trash2 className="w-4 h-4 text-sky-400" /> Auto-delete Queue</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Pending", value: queue ? queue.pending : "—" },
            { label: "Deleted", value: queue ? queue.deleted : "—" },
            { label: "Failed", value: queue ? queue.failed : "—" },
            { label: "Banned users", value: queue ? queue.banned : "—" },
          ].map((s) => (
            <div key={s.label} className="bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-3">
              <p className="text-[11px] text-slate-500">{s.label}</p>
              <p className="text-lg font-semibold text-slate-100">{s.value}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">
          A delivered file is queued once it is sent, then a scheduled sweep deletes it from Telegram. Failed = Telegram rejected the delete (for example a message older than 48 hours).
        </p>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-sky-400" /> Filter &amp; Admins</h2>
        <Toggle
          on={form.filter_enabled}
          onClick={() => setForm({ ...form, filter_enabled: !form.filter_enabled })}
          label="Auto-filter ON"
          hint="When off, the bot will not answer searches."
        />
        <div>
          <label className="text-xs text-slate-500 mb-1.5 block">Admin Telegram IDs</label>
          <input
            value={form.admins}
            onChange={(e) => setForm({ ...form, admins: e.target.value })}
            placeholder="123456789, 987654321"
            className={inputCls}
          />
          <p className="text-[11px] text-slate-600 mt-1">Separate with commas. Send <span className="font-mono text-slate-400">/id</span> in the bot to get your own ID.</p>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-1.5 block flex items-center gap-1.5"><Radio className="w-3.5 h-3.5" /> Log channel</label>
          <input
            value={form.log_channel}
            onChange={(e) => setForm({ ...form, log_channel: e.target.value })}
            placeholder="@mychannel ya -1001234567890"
            className={inputCls}
          />
          <p className="text-[11px] text-slate-600 mt-1">New files, deliveries and bans are logged here.</p>
        </div>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><Scissors className="w-4 h-4 text-sky-400" /> URL Shortener</h2>
        <Toggle
          on={form.shortener_enabled}
          onClick={() => setForm({ ...form, shortener_enabled: !form.shortener_enabled })}
          label="Shorten unlock links"
          hint="When off, the direct app link is used."
        />
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">Shortener site</label>
            <input
              value={form.shortener_site}
              onChange={(e) => setForm({ ...form, shortener_site: e.target.value })}
              placeholder="https://shortner.site"
              className={inputCls}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">API key</label>
            <input
              value={form.shortener_api}
              onChange={(e) => setForm({ ...form, shortener_api: e.target.value })}
              placeholder="API key"
              className={inputCls}
            />
            <p className="text-[11px] text-slate-600 mt-1">A saved key is never shown again — enter a new one to change it.</p>
          </div>
        </div>
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-medium rounded-xl px-6 py-3 disabled:opacity-60 transition-all"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Controls
      </button>
      {message && <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>}
    </div>
  );
}