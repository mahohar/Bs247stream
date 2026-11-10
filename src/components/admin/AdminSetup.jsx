import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Save, KeyRound, Globe, CheckCircle2, XCircle, Bot, Users, Trash2, Plus, RefreshCw, Star, Eye } from "lucide-react";

export default function AdminSetup() {
  const [info, setInfo] = useState(null);
  const [bots, setBots] = useState([]);
  const [token, setToken] = useState("");
  const [botBusy, setBotBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editToken, setEditToken] = useState("");
  const [channels, setChannels] = useState([]);
  const [newChannelId, setNewChannelId] = useState("");
  const [newChannelTitle, setNewChannelTitle] = useState("");
  const [channelBusy, setChannelBusy] = useState(false);
  const [displayId, setDisplayId] = useState("");
  const [displayBusy, setDisplayBusy] = useState(false);
  const [message, setMessage] = useState(null);

  const load = async () => {
    try {
      const res = await base44.functions.invoke("setupBot", {});
      setInfo(res.data);
      setBots(res.data.bots || []);
      setChannels(res.data.channels || []);
      const shown = (res.data.bots || []).find(
        (b) => b.username && b.username === res.data.display_bot_username
      );
      setDisplayId(shown ? shown.id : "");
    } catch (e) {
      setMessage({ ok: false, text: "Setup data load nahi hua. Dobara try karo." });
    }
  };

  useEffect(() => { load(); }, []);

  const applyBotRes = (d) => {
    setBots(d.bots || []);
    setInfo((prev) => ({ ...(prev || {}), ...d }));
    if (d.webhook_error) {
      setMessage({ ok: false, text: `Webhook set nahi hua: ${d.webhook_error}. App publish hone ke baad dobara Activate dabao.` });
    } else if (d.webhook_set) {
      setMessage({ ok: true, text: `@${d.bot_username} active hai + webhook set ho gaya. Ab bot kaam karega!` });
    } else if (!info?.app_url) {
      setMessage({ ok: true, text: "Bot save ho gaya. Webhook app publish hone ke baad set hota hai — publish karke dobara Activate dabao." });
    } else {
      setMessage({ ok: true, text: "Done." });
    }
  };

  const addBot = async () => {
    if (!token.trim()) return;
    setBotBusy(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("setupBot", { add_bot: { token: token.trim() } });
      applyBotRes(res.data);
      setToken("");
      setEditingId(null);
    } catch (e) {
      const msg = e?.response?.data?.error;
      setMessage({ ok: false, text: msg ? `Bot add fail: ${msg}` : "Bot add fail — token sahi hai? BotFather se copy karo." });
    }
    setBotBusy(false);
  };

  const activateBot = async (b) => {
    setBotBusy(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("setupBot", { activate_bot: b.id });
      applyBotRes(res.data);
    } catch (e) {
      setMessage({ ok: false, text: "Activate fail. Dobara try karo." });
    }
    setBotBusy(false);
  };

  const removeBot = async (b) => {
    setBotBusy(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("setupBot", { remove_bot: b.id });
      setBots(res.data.bots || []);
      setInfo((prev) => ({ ...(prev || {}), ...res.data }));
      setMessage(
        res.data.removed_was_active
          ? { ok: false, text: `@${b.username} delete ho gaya — ye active bot tha. Kisi doosre bot ko Activate karo ya naya token add karo.` }
          : { ok: true, text: `@${b.username} delete ho gaya.` }
      );
    } catch (e) {
      setMessage({ ok: false, text: "Delete fail. Dobara try karo." });
    }
    setBotBusy(false);
  };

  const saveBotUpdate = async (b) => {
    if (!editToken.trim()) return;
    setBotBusy(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("setupBot", { update_bot: { id: b.id, token: editToken.trim() } });
      applyBotRes(res.data);
      setEditingId(null);
      setEditToken("");
    } catch (e) {
      const msg = e?.response?.data?.error;
      setMessage({ ok: false, text: msg ? `Update fail: ${msg}` : "Update fail — naya token sahi hai?" });
    }
    setBotBusy(false);
  };

  const saveDisplay = async () => {
    setDisplayBusy(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("setupBot", { set_display_bot: displayId });
      setInfo((prev) => ({ ...(prev || {}), ...res.data }));
      setMessage({
        ok: true,
        text: res.data.display_bot_username
          ? `Site par ab @${res.data.display_bot_username} dikhega.`
          : "Site par active bot dikhega (default).",
      });
    } catch (e) {
      setMessage({ ok: false, text: "Display bot save nahi hua. Dobara try karo." });
    }
    setDisplayBusy(false);
  };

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

  return (
    <div className="space-y-5">
      {/* Status */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6">
        <h2 className="font-semibold mb-4 sm:mb-5 flex items-center gap-2"><Bot className="w-4 h-4 text-sky-400" /> Bot Status</h2>
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <StatusChip
            icon={info?.token_set ? CheckCircle2 : XCircle}
            ok={info?.token_set}
            label="Active Bot"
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
          <p className="text-xs text-slate-500 mt-4 break-words">App URL: <span className="text-slate-300 font-mono break-all">{info.app_url}</span></p>
        )}
      </div>

      {/* Bots */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2"><KeyRound className="w-4 h-4 text-sky-400" /> My Bots ({bots.length})</h2>
        <p className="text-[11px] text-slate-500">Jitne bots chaho add karo — ek time pe ek active hota hai (webhook usi pe chalta hai). Baaki list me save rehte hain, kabhi bhi Activate, Update ya Delete kar sakte ho.</p>

        {bots.map((b) => (
          <div key={b.id} className="bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Bot className={`w-5 h-5 shrink-0 ${b.active ? "text-emerald-400" : "text-slate-600"}`} />
                <div className="min-w-0">
                  <div className="text-sm truncate flex items-center gap-2">
                    {b.username ? `@${b.username}` : "Unknown bot"}
                    {b.active && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-full px-2 py-0.5">Active</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono truncate">{b.token_masked}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {editingId === b.id ? null : (
                  <>
                    {!b.active && (
                      <button
                        onClick={() => activateBot(b)}
                        disabled={botBusy}
                        className="inline-flex items-center gap-1 text-xs text-sky-300 border border-sky-500/30 rounded-lg px-2.5 py-1.5 hover:bg-sky-500/10 disabled:opacity-40"
                      >
                        <Star className="w-3.5 h-3.5" /> Activate
                      </button>
                    )}
                    <button
                      onClick={() => { setEditingId(b.id); setEditToken(""); }}
                      disabled={botBusy}
                      className="text-slate-500 hover:text-sky-300 px-2 disabled:opacity-40"
                      title="Update token"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => removeBot(b)}
                  disabled={botBusy}
                  className="text-slate-500 hover:text-rose-400 px-2 disabled:opacity-40"
                  title="Delete bot"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            {editingId === b.id && (
              <div className="mt-3 flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={editToken}
                  onChange={(e) => setEditToken(e.target.value)}
                  placeholder="Naya BotFather token paste karo"
                  className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-sky-500/60"
                />
                <button
                  onClick={() => saveBotUpdate(b)}
                  disabled={botBusy || !editToken.trim()}
                  className="inline-flex items-center justify-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-xl px-4 py-2.5 sm:py-0 hover:bg-sky-500/10 disabled:opacity-40 whitespace-nowrap"
                >
                  {botBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save
                </button>
                <button
                  onClick={() => { setEditingId(null); setEditToken(""); }}
                  className="text-xs text-slate-500 hover:text-slate-300 px-2 py-1 self-start sm:self-auto"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
        {!bots.length && (
          <p className="text-xs text-slate-600 border border-dashed border-slate-800 rounded-xl px-4 py-3 text-center">
            Abhi koi bot nahi — niche token paste karke pehla bot add karo.
          </p>
        )}

        <div className="border-t border-slate-800 pt-4 space-y-2">
          <label className="text-xs text-slate-500 mb-1.5 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" /> Website par kaunsa bot dikhe
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={displayId}
              onChange={(e) => setDisplayId(e.target.value)}
              className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sky-500/60"
            >
              <option value="">
                Default — active bot{info?.bot_username ? ` (@${info.bot_username})` : ""}
              </option>
              {bots.map((b) => (
                <option key={b.id} value={b.id}>
                  @{b.username}{b.active ? " (active)" : ""}
                </option>
              ))}
            </select>
            <button
              onClick={saveDisplay}
              disabled={displayBusy || !bots.length}
              className="inline-flex items-center justify-center gap-2 border border-sky-500/30 text-sky-300 hover:bg-sky-500/10 text-sm font-medium rounded-xl px-5 py-3 disabled:opacity-40 transition-all whitespace-nowrap"
            >
              {displayBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Site ke bot buttons aur bot username isi bot ka dikhega. Search, filter aur webhook waise hi active bot par chalte hain.
          </p>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <label className="text-xs text-slate-500 mb-1.5 block">Naya Bot Add Karo (BotFather Token)</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="123456:ABC-DEF..."
              className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-sky-500/60"
            />
            <button
              onClick={addBot}
              disabled={botBusy || !token.trim()}
              className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-sm font-medium rounded-xl px-5 py-3 disabled:opacity-60 transition-all whitespace-nowrap"
            >
              {botBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Add Bot
            </button>
          </div>
        </div>
        {message && (
          <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>
        )}
      </div>

      {/* Channels */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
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
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={newChannelId}
            onChange={(e) => setNewChannelId(e.target.value)}
            placeholder="Channel ID (-100...)"
            className="w-full sm:w-1/2 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:border-sky-500/60"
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
            className="inline-flex items-center justify-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-xl px-4 py-2.5 hover:bg-sky-500/10 disabled:opacity-40 whitespace-nowrap"
          >
            {channelBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} Add
          </button>
        </div>
        <p className="text-[11px] text-slate-600">Private channels me bot ko admin banane par bhi files us channel se aane lagengi — ID manually add karne ki zaroorat nahi, auto-detect ho jayega.</p>
      </div>

      <div className="text-xs text-slate-500 leading-relaxed border border-slate-800 rounded-2xl p-4 sm:p-5">
        <p className="font-medium text-slate-400 mb-1">Setup steps:</p>
        <p>1. @BotFather pe bot banao → token copy karo. 2. Token yahan <b>Add Bot</b> karo — jitne bots chaho add karo, phir jo sahi lage us par <b>Activate</b> dabao (ek time pe ek hi active chalta hai). Bot ka token kabhi badle to usi row ke <b>Update</b> button se naya token daal do. 3. Active bot ko <b>saare channels (7/8 sabhi)</b> me admin banao (post + delete rights ke saath) — channels khud detect honge aur sabki files index hongi. 4. App <b>publish</b> karo, phir Activate dobara dabao — webhook set ho jayega.</p>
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