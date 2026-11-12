import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Plus, Trash2, Bot, Copy, CheckCircle2, AlertTriangle, Save, Database } from "lucide-react";
import CloneChannels from "@/components/admin/CloneChannels";

const inputCls = "w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-sky-500/60";

function CloneCard({ clone, onRefresh, onError }) {
  const [token, setToken] = useState("");
  const [form, setForm] = useState({
    unlock_seconds: clone.unlock_seconds ?? 60,
    auto_delete_minutes: clone.auto_delete_minutes ?? 30,
    ad_links: (clone.ad_links && clone.ad_links.length ? clone.ad_links : [""]).join("\n"),
    join_check_required: !!clone.join_check_required,
  });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const call = async (payload) => {
    setBusy(true);
    try {
      const res = await base44.functions.invoke("cloneBot", { public_id: clone.public_id, ...payload });
      if (res.data.error) onError(res.data.error);
      onRefresh(res.data.clones);
    } catch (e) {
      onError(e?.response?.data?.error || "Something went wrong.");
    }
    setBusy(false);
  };

  const save = () => call({
    action: "update",
    ...(token.trim() ? { token: token.trim() } : {}),
    unlock_seconds: Number(form.unlock_seconds),
    auto_delete_minutes: Number(form.auto_delete_minutes),
    ad_links: form.ad_links.split("\n").map((l) => l.trim()).filter(Boolean),
    join_check_required: form.join_check_required,
  }).then(() => setToken(""));

  const copyUrl = () => {
    if (!clone.webhook_url) return;
    navigator.clipboard.writeText(clone.webhook_url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center">
            <Bot className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <div className="font-semibold text-sm">{clone.bot_username ? `@${clone.bot_username}` : "Bot not connected"}</div>
            <div className="text-[11px] text-slate-500">
              {clone.token_set ? clone.token_masked : "Enter token"} · {clone.webhook_set ? "webhook active" : "webhook pending"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {clone.webhook_set && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          <button onClick={() => call({ action: "delete" })} disabled={busy} className="text-slate-500 hover:text-rose-400 p-1">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-sky-400" /> Shared database
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {clone.shared_index ? "The full index + TeraBox data works in this clone too" : "Only this clone's own files"}
          </div>
          <div className="text-[11px] text-slate-600 mt-0.5">
            {clone.own_files ?? 0} own · {clone.total_files ?? 0} shared files · {clone.terabox_total ?? 0} TeraBox
          </div>
        </div>
        <button
          onClick={() => call({ action: "update", shared_index: !clone.shared_index })}
          disabled={busy}
          className={`shrink-0 text-[11px] font-semibold rounded-lg px-3 py-2 border disabled:opacity-50 ${clone.shared_index ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300" : "border-slate-700 text-slate-400"}`}
        >
          {clone.shared_index ? "ON" : "OFF"}
        </button>
      </div>

      <div>
        <label className="text-[11px] text-slate-500 mb-1 block">BotFather se bot token</label>
        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder={clone.token_set ? "Naya token (optional)" : "123456789:AA..."}
          className={inputCls}
        />
      </div>

      <CloneChannels clone={clone} />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] text-slate-500 mb-1 block">Unlock timer (sec)</label>
          <input type="number" value={form.unlock_seconds} onChange={(e) => setForm({ ...form, unlock_seconds: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className="text-[11px] text-slate-500 mb-1 block">Auto-delete (min)</label>
          <input type="number" value={form.auto_delete_minutes} onChange={(e) => setForm({ ...form, auto_delete_minutes: e.target.value })} className={inputCls} />
        </div>
      </div>

      <div>
        <label className="text-[11px] text-slate-500 mb-1 block">Ad links (ek line me ek — Label :: URL)</label>
        <textarea
          rows={3}
          value={form.ad_links}
          onChange={(e) => setForm({ ...form, ad_links: e.target.value })}
          placeholder={"Sponsor 1 :: https://..."}
          className={`${inputCls} resize-none font-mono text-xs`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={save} disabled={busy} className="inline-flex items-center gap-1.5 bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-sm font-medium rounded-lg px-4 py-2 disabled:opacity-50">
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
        </button>
        <button onClick={() => call({ action: "set_webhook" })} disabled={busy || !clone.token_set} className="text-xs border border-slate-700 rounded-lg px-3 py-2 text-slate-300 hover:border-slate-500 disabled:opacity-40">
          Re-set webhook
        </button>
        <button onClick={copyUrl} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-sky-300 max-w-full sm:max-w-[18rem] min-w-0">
          {copied ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span className="truncate font-mono">{clone.webhook_url || "webhook url"}</span>
        </button>
      </div>

      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-500 space-y-1">
        <div>Import key (for bulk import): <span className="font-mono text-slate-300 break-all">{clone.import_key}</span></div>
        <div>Channels: {(clone.channels || []).length ? clone.channels.map((c) => c.title || c.id).join(", ") : "none yet — make the bot an admin in a channel"}</div>
      </div>
    </div>
  );
}

export default function AdminClones() {
  const [clones, setClones] = useState(null);
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState(null);

  const load = async () => {
    try {
      const res = await base44.functions.invoke("cloneBot", { action: "list" });
      setClones(res.data.clones || []);
    } catch (e) {
      setMessage({ ok: false, text: "Could not load the clones." });
      setClones([]);
    }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    setCreating(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("cloneBot", { action: "create" });
      if (res.data.error) setMessage({ ok: false, text: res.data.error });
      else setClones(res.data.clones || []);
    } catch (e) {
      setMessage({ ok: false, text: e?.response?.data?.error || "The clone was not created." });
    }
    setCreating(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
        <h2 className="font-semibold flex items-center gap-2"><Bot className="w-4 h-4 text-sky-400" /> Apna Clone Banao</h2>
        <p className="text-xs text-slate-500">
          A clone runs the whole system — indexing, search, unlock page, ads, auto-delete — along with the full database (old + new files, TeraBox titles). As soon as a clone is created, the main bot&apos;s settings (timer, ad links, force-join, language) are copied; you only need to enter its own bot token.
        </p>
        <button onClick={create} disabled={creating} className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 text-white font-medium rounded-xl px-5 py-2.5 text-sm disabled:opacity-50">
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Naya Clone
        </button>
        {message && <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>}
      </div>

      {!clones && <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-sky-400" /></div>}

      {clones && clones.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-8">No clones yet — create one above.</p>
      )}

      {clones && clones.map((c) => (
        <CloneCard
          key={c.id}
          clone={c}
          onRefresh={(list) => list && setClones(list)}
          onError={(text) => setMessage({ ok: false, text })}
        />
      ))}

      <div className="flex items-start gap-3 bg-amber-500/5 border border-amber-500/25 rounded-2xl p-5">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/80 leading-relaxed">
          Setup from the token alone: create a bot on BotFather → save the token (the webhook is set automatically and the main bot&apos;s settings and full index are copied) → search runs on the whole database right away. To send Telegram files the clone bot must be an admin in the channel (Telegram&apos;s rule) — the panel&apos;s "Add the bot to the channel" does it in one tap. In a channel where it is not added, the file still comes through the bridge as a stream/download link, and TeraBox titles open in the player without any access.
        </p>
      </div>
    </div>
  );
}