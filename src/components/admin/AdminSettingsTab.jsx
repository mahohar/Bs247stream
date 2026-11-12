import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Save, SlidersHorizontal, Link2, Trash2, Plus, Lock, Search } from "lucide-react";
import AdminBotControls from "@/components/admin/AdminBotControls";

const inputCls = "w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500/60";

function ToggleRow({ on, onClick, label, hint }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3.5">
      <span className="min-w-0 text-sm">
        {label}
        <span className="block text-[11px] text-slate-500">{hint}</span>
      </span>
      <button
        type="button"
        onClick={onClick}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-sky-500" : "bg-slate-700"}`}
      >
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform" style={{ transform: on ? "translateX(20px)" : "translateX(0)" }} />
      </button>
    </label>
  );
}

export default function AdminSettingsTab() {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const load = async () => {
    try {
      const res = await base44.functions.invoke("setupBot", {});
      setForm({
        unlock_seconds: res.data.unlock_seconds || 60,
        ad_links: res.data.ad_links && res.data.ad_links.length ? res.data.ad_links : [""],
        join_check_required: !!res.data.join_check_required,
        force_channels: res.data.force_channels || [],
        clean_chat: !!res.data.clean_chat,
        clean_chat_minutes: res.data.clean_chat_minutes || 60,
        auto_delete_minutes: res.data.auto_delete_minutes || 30,
        welcome_message: res.data.welcome_message || "",
        referral_rewards: res.data.referral_rewards == null ? 1 : Number(res.data.referral_rewards),
        bot_language: res.data.bot_language || "hinglish",
        filter_enabled: res.data.filter_enabled !== false,
        web_search_enabled: res.data.web_search_enabled !== false,
      });
    } catch (e) {
      setMessage({ ok: false, text: "Could not load the settings." });
    }
  };

  useEffect(() => { load(); }, []);

  if (!form) {
    return <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-sky-400" /></div>;
  }

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await base44.functions.invoke("saveSettings", form);
      setMessage({ ok: true, text: "Settings saved. They apply to new files right away." });
    } catch (e) {
      setMessage({ ok: false, text: "Save failed — please try again." });
    }
    setSaving(false);
  };

  const setForceChannel = (i, field, val) => {
    const next = form.force_channels.map((ch, j) => (j === i ? { ...ch, [field]: val } : ch));
    setForm({ ...form, force_channels: next });
  };

  const setAdLink = (i, val) => {
    const next = [...form.ad_links];
    next[i] = val;
    setForm({ ...form, ad_links: next });
  };

  const linkLabel = (l) => {
    const idx = l.indexOf("::");
    return idx === -1 ? "" : l.slice(0, idx).trim();
  };
  const linkUrl = (l) => {
    const idx = l.indexOf("::");
    return idx === -1 ? l : l.slice(idx + 2).trim();
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-5">
        <h2 className="font-semibold flex items-center gap-2"><SlidersHorizontal className="w-4 h-4 text-sky-400" /> Unlock &amp; Delivery</h2>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">Auto-delete after delivery (minutes)</label>
            <input
              type="number"
              min="1"
              max="1440"
              value={form.auto_delete_minutes}
              onChange={(e) => setForm({ ...form, auto_delete_minutes: Number(e.target.value) })}
              className={inputCls}
            />
            <p className="text-[11px] text-slate-600 mt-1">How many minutes after sending a file it is deleted.</p>
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">1 referral par free unlocks</label>
            <input
              type="number"
              min="1"
              max="50"
              value={form.referral_rewards}
              onChange={(e) => setForm({ ...form, referral_rewards: Number(e.target.value) })}
              className={inputCls}
            />
            <p className="text-[11px] text-slate-600 mt-1">A user gets this many files completely free per successful referral (no ads/timer).</p>
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-500 mb-1.5 block">Bot ki language</label>
          <select
            value={form.bot_language}
            onChange={(e) => setForm({ ...form, bot_language: e.target.value })}
            className={inputCls}
          >
            <option value="hinglish">Hinglish (default)</option>
            <option value="english">English</option>
            <option value="hindi">हिंदी (Hindi)</option>
          </select>
          <p className="text-[11px] text-slate-600 mt-1">Bot ke saare user-facing messages isi language me jayenge.</p>
        </div>

      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div>
          <h2 className="font-semibold flex items-center gap-2"><Search className="w-4 h-4 text-sky-400" /> Search</h2>
          <p className="text-[11px] text-slate-500 mt-1">Turn the website&apos;s Telegram file search and the bot&apos;s search on or off separately.</p>
        </div>
        <ToggleRow
          on={form.web_search_enabled}
          onClick={() => setForm({ ...form, web_search_enabled: !form.web_search_enabled })}
          label="Website file search (from Telegram)"
          hint="Off: no Telegram files are shown on the site's Files page. Plex and downloads keep working."
        />
        <ToggleRow
          on={form.filter_enabled}
          onClick={() => setForm({ ...form, filter_enabled: !form.filter_enabled })}
          label="Telegram bot search"
          hint="Off: the bot will not answer searches; the site index keeps building."
        />
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold flex items-center gap-2"><Lock className="w-4 h-4 text-sky-400" /> Force Join</h2>
            <p className="text-[11px] text-slate-500 mt-1">Users who have not joined get no file — both search and delivery are checked.</p>
          </div>
          <button
            type="button"
            onClick={() => setForm({ ...form, join_check_required: !form.join_check_required })}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${form.join_check_required ? "bg-sky-500" : "bg-slate-700"}`}
          >
            <span className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform" style={{ transform: form.join_check_required ? "translateX(20px)" : "translateX(0)" }} />
          </button>
        </div>

        {form.force_channels.map((ch, i) => (
          <div key={i} className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <input
              value={ch.title || ""}
              onChange={(e) => setForceChannel(i, "title", e.target.value)}
              placeholder="Channel naam (button par)"
              className={`${inputCls} sm:w-1/4`}
            />
            <input
              value={ch.link || ""}
              onChange={(e) => setForceChannel(i, "link", e.target.value)}
              placeholder="https://t.me/+xxxx ya https://t.me/username"
              className={`${inputCls} sm:flex-1`}
            />
            <input
              value={ch.chat_id || ""}
              onChange={(e) => setForceChannel(i, "chat_id", e.target.value)}
              placeholder="-100... (optional)"
              className={`${inputCls} sm:w-1/4`}
            />
            <button
              onClick={() => setForm({ ...form, force_channels: form.force_channels.filter((_, j) => j !== i) })}
              className="self-end sm:self-auto text-slate-500 hover:text-rose-400 p-2"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <button
          onClick={() => setForm({ ...form, force_channels: [...form.force_channels, { title: "", link: "", chat_id: "" }] })}
          disabled={form.force_channels.length >= 5}
          className="inline-flex items-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-full px-3 py-1.5 hover:bg-sky-500/10 disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" /> Add force-join channel
        </button>
        <p className="text-[11px] text-slate-600">For a private channel give both the invite link and the chat ID. The bot must be an admin in that channel.</p>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <label className="flex items-center justify-between cursor-pointer">
          <span className="text-sm">
            Chat auto-clean
            <span className="block text-[11px] text-slate-500">When on, all bot messages are deleted on their own after the set time — the chat stays clean.</span>
          </span>
          <button
            type="button"
            onClick={() => setForm({ ...form, clean_chat: !form.clean_chat })}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${form.clean_chat ? "bg-sky-500" : "bg-slate-700"}`}
          >
            <span className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform" style={{ transform: form.clean_chat ? "translateX(20px)" : "translateX(0)" }} />
          </button>
        </label>
        {form.clean_chat && (
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">Delete messages (after minutes)</label>
            <input
              type="number"
              min="1"
              max="1440"
              value={form.clean_chat_minutes}
              onChange={(e) => setForm({ ...form, clean_chat_minutes: Number(e.target.value) })}
              className={`${inputCls} sm:w-48`}
            />
            <p className="text-[11px] text-slate-600 mt-1">The bot&apos;s own messages are deleted after these many minutes. The bot cannot delete messages sent by users — users delete those themselves.</p>
          </div>
        )}
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold flex items-center gap-2"><Link2 className="w-4 h-4 text-sky-400" /> Adsterra Ad Links</h2>
          <button
            onClick={() => setForm({ ...form, ad_links: [...form.ad_links, ""] })}
            disabled={form.ad_links.length >= 5}
            className="inline-flex items-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-full px-3 py-1.5 hover:bg-sky-500/10 disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Add link
          </button>
        </div>
        <p className="text-[11px] text-slate-500 -mt-2">Format: <span className="font-mono text-slate-400">Label :: https://adsterra-link.com/xyz</span> — ye links unlock page par buttons banenge.</p>
        {form.ad_links.map((l, i) => (
          <div key={i} className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <input
              value={linkLabel(l)}
              onChange={(e) => setAdLink(i, `${e.target.value} :: ${linkUrl(l)}`)}
              placeholder={`Sponsor ${i + 1}`}
              className={`${inputCls} sm:w-1/3`}
            />
            <input
              value={linkUrl(l)}
              onChange={(e) => setAdLink(i, `${linkLabel(l)}${linkLabel(l) ? " :: " : ""}${e.target.value}`)}
              placeholder="https://..."
              className={inputCls}
            />
            <button
              onClick={() => setForm({ ...form, ad_links: form.ad_links.filter((_, j) => j !== i) })}
              className="self-end sm:self-auto text-slate-500 hover:text-rose-400 p-2"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
        <h2 className="font-semibold">Welcome Message</h2>
        <textarea
          rows={3}
          value={form.welcome_message}
          onChange={(e) => setForm({ ...form, welcome_message: e.target.value })}
          placeholder="What the bot sends on /start. {{name}} = the user's name. Leave empty to send the default message."
          className={`${inputCls} resize-none`}
        />
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-medium rounded-xl px-6 py-3 disabled:opacity-60 transition-all"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Settings
      </button>
      {message && <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>}

      <AdminBotControls />
    </div>
  );
}