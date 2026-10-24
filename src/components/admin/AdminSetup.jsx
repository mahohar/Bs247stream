import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Save, KeyRound, Globe, CheckCircle2, XCircle, Bot, Users, Trash2, Plus } from "lucide-react";

export default function AdminSetup() {
  const [info, setInfo] = useState(null);
  const [token, setToken] = useState("");
  const [channels, setChannels] = useState([]);
  const [newChannelId, setNewChannelId] = useState("");
  const [newChannelTitle, setNewChannelTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [channelBusy, setChannelBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = async () => {
    try {
      const res = await base44.functions.invoke("setupBot", {});
      setInfo(res.data);
      setChannels(res.data.channels || []);
    } catch (e) {
      setMessage({ ok: false, text: "Setup data load nahi hua. Dobara try karo." });
    }
  };

  useEffect(() => { load(); }, []);

  const addChannel = async () => {
    if (!newChannelId.trim()) return;
    setChannelBusy(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("setupBot", {
        add_channel: { id: newChannelId.trim(), title: newChannelTitle.trim() },
      });
      setChannels(res.data.channels || []);
      setNewChannelId("");
      setNewChannelTitle("");
      setMessage({ ok: true, text: "Channel add ho gaya — bot ko us channel me admin bana mat bhulo." });
    } catch (e) {
      setMessage({ ok: false, text: "Channel add nahi hua. Dobara try karo." });
    }
    setChannelBusy(false);
  };

  const removeChannel = async (c) => {
    setChannelBusy(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("setupBot", { remove_channel: c.id });
      setChannels(res.data.channels || []);
    } catch (e) {
      setMessage({ ok: false, text: "Channel remove nahi hua. Dobara try karo." });
    }
    setChannelBusy(false);
  };

  const save = async () => {
    if (!token.trim()) return;
    setSaving(true);
    setMessage(null);
    try {
      const payload = {};
      if (token.trim()) payload.token = token.trim();
      const res = await base44.functions.invoke("setupBot", payload);
      const d = res.data;
      setInfo((prev) => ({ ...(prev || {}), ...d }));
      if (d.webhook_error) {
        setMessage({ ok: false, text: `Webhook set nahi hua: ${d.webhook_error}. App publish hone ke baad phir se try karo.` });
      } else if (d.webhook_set) {
        setMessage({ ok: true, text: `Bot @${d.bot_username} connected + webhook set ho gaya. Ab bot kaam karega!` });
      } else {
        setMessage({ ok: true, text: "Token saved. Webhook app publish hone ke baad set hota hai — publish karke phir se Save dabao." });
      }
      setToken("");
    } catch (e) {
      const msg = e?.response?.data?.error;
      setMessage({ ok: false, text: msg ? `Save fail: ${msg}` : "Save fail — token sahi hai? BotFather se copy karo." });
    }
    setSaving(false);
  };

  return (
    <div className="space-y-5">
      {/* Status */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
        <h2 className="font-semibold mb-5 flex items-center gap-2"><Bot className="w-4 h-4 text-sky-400" /> Bot Status</h2>
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <StatusChip
            icon={info?.token_set ? CheckCircle2 : XCircle}
            ok={info?.token_set}
            label="Bot Token"
            value={info?.token_set ? "Set" : "Not set"}
          />
          <StatusChip
            icon={info?.webhook_set ? CheckCircle2 : XCircle}
            ok={info?.webhook_set}
            label="Webhook"
            value={info?.webhook_set ? "Connected" : "Pending"}
          />
          <StatusChip
            icon={Globe}
            ok={!!info?.bot_username}
            label="Bot Username"
            value={info?.bot_username ? `@${info.bot_username}` : "—"}
          />
        </div>
        {info?.app_url && (
          <p className="text-xs text-slate-500 mt-4">App URL: <span className="text-slate-300 font-mono">{info.app_url}</span></p>
        )}
      </div>

      {/* Token form */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><KeyRound className="w-4 h-4 text-sky-400" /> Bot Connect</h2>
        <div>
          <label className="text-xs text-slate-500 mb-1.5 block">BotFather Bot Token</label>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="123456:ABC-DEF..."
            className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-sky-500/60"
          />
        </div>
        <div className="border-t border-slate-800 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2"><Users className="w-4 h-4 text-sky-400" /> Channels ({channels.length})</h3>
            <p className="text-[11px] text-slate-500">Bot jaise hi kisi channel me admin hota hai, wo yahan auto add ho jata hai.</p>
          </div>
          {channels.map((c) => (
            <div key={c.id} className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3">
              <div className="min-w-0">
                <div className="text-sm truncate">{c.title || "Untitled channel"}</div>
                <div className="text-[11px] text-slate-500 font-mono truncate">{c.id}{c.username ? ` · @${c.username}` : ""}</div>
              </div>
              <button
                onClick={() => removeChannel(c)}
                disabled={channelBusy}
                className="text-slate-500 hover:text-rose-400 px-2 disabled:opacity-40"
                title="Remove channel"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {!channels.length && (
            <p className="text-xs text-slate-600 border border-dashed border-slate-800 rounded-xl px-4 py-3 text-center">
              Abhi koi channel nahi — bot ko channels me admin banao, ya niche se manually add karo.
            </p>
          )}
          <div className="flex gap-2">
            <input
              value={newChannelId}
              onChange={(e) => setNewChannelId(e.target.value)}
              placeholder="Channel ID (-100...)"
              className="w-1/2 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-sky-500/60"
            />
            <input
              value={newChannelTitle}
              onChange={(e) => setNewChannelTitle(e.target.value)}
              placeholder="Channel ka naam (optional)"
              className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-sky-500/60"
            />
            <button
              onClick={addChannel}
              disabled={channelBusy || !newChannelId.trim()}
              className="inline-flex items-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-xl px-4 hover:bg-sky-500/10 disabled:opacity-40 whitespace-nowrap"
            >
              {channelBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add
            </button>
          </div>
          <p className="text-[11px] text-slate-600">Private channels me bot ko admin banane par bhi files us channel se aane lagengi — ID manually add karne ki zaroorat nahi, auto-detect ho jayega.</p>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-medium rounded-xl px-6 py-3 disabled:opacity-60 transition-all"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Connect Bot &amp; Set Webhook
        </button>
        {message && (
          <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>
        )}
        <div className="text-xs text-slate-500 leading-relaxed border-t border-slate-800 pt-4">
          <p className="font-medium text-slate-400 mb-1">Setup steps:</p>
          <p>1. @BotFather pe naya bot banao → token copy karo. 2. Bot ko <b>saare channels (7/8 sabhi)</b> me admin banao (post messages + delete rights ke saath) — channels khud detect ho jayenge aur sabki files index hongi. 3. Token yahan paste karke save karo — webhook app publish hone ke baad hi set hota hai.</p>
        </div>
      </div>
    </div>
  );
}

function StatusChip({ icon: Icon, ok, label, value }) {
  return (
    <div className="flex items-center gap-3 bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3">
      <Icon className={`w-5 h-5 shrink-0 ${ok ? "text-emerald-400" : "text-rose-400"}`} />
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-widest text-slate-500">{label}</div>
        <div className="truncate">{value}</div>
      </div>
    </div>
  );
}