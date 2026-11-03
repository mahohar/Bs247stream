import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Save, Link2, KeyRound, CheckCircle2, XCircle, Activity, Radio } from "lucide-react";
import AdminFilebot from "@/components/admin/AdminFilebot";

export default function AdminBridge() {
  const [cfg, setCfg] = useState(null);
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);

  const applyConfig = (d) => {
    if (!d || d.error) return;
    setCfg(d);
    setUrl(d.bridge_url || "");
    setEnabled(d.enabled !== false);
    setKey("");
  };

  const load = async () => {
    try {
      const res = await base44.functions.invoke("bridgeConfig", { action: "get" });
      applyConfig(res.data);
    } catch (e) {
      setMessage({ ok: false, text: "Bridge settings load nahi hui. Dobara try karo." });
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!url.trim()) return;
    setBusy("save");
    setMessage(null);
    try {
      const res = await base44.functions.invoke("bridgeConfig", {
        action: "save",
        bridge_url: url.trim(),
        bridge_key: key.trim(),
        enabled,
      });
      if (res.data.error) {
        setMessage({ ok: false, text: res.data.error === "bridge_key_required" ? "Pehli baar save karte waqt bridge key bhi daalo." : "URL sahi nahi hai (https://...)." });
      } else {
        applyConfig(res.data);
        setMessage({ ok: true, text: "Bridge settings save ho gayi." });
      }
    } catch (e) {
      setMessage({ ok: false, text: "Save fail. Dobara try karo." });
    }
    setBusy("");
  };

  const test = async () => {
    setBusy("test");
    setMessage(null);
    try {
      const res = await base44.functions.invoke("bridgeConfig", { action: "test" });
      applyConfig(res.data);
      if (res.data.ok) {
        setMessage({ ok: true, text: `Bridge connected${res.data.account ? ` — account: ${res.data.account}` : ""}` });
      } else {
        setMessage({ ok: false, text: `Bridge se connect nahi hua: ${res.data.error || "unknown error"}` });
      }
    } catch (e) {
      setMessage({ ok: false, text: "Test fail — bridge URL/key check karo." });
    }
    setBusy("");
  };

  const healthy = cfg?.last_status === "ok";
  const failed = cfg?.last_status === "error";

  return (
    <div className="space-y-5">
      <AdminFilebot />

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold flex items-center gap-2"><Radio className="w-4 h-4 text-sky-400" /> MTProto Bridge</h2>
          <span className={`text-[10px] font-semibold uppercase tracking-wide rounded-full px-2.5 py-1 border ${
            healthy && cfg?.configured && enabled
              ? "text-emerald-300 bg-emerald-500/10 border-emerald-500/30"
              : failed
                ? "text-rose-300 bg-rose-500/10 border-rose-500/30"
                : "text-slate-400 bg-slate-800/60 border-slate-700"
          }`}>
            {healthy && cfg?.configured && enabled ? "Connected" : failed ? "Error" : cfg?.configured ? "Not tested" : "Not set"}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          Private channel ki videos site par stream karne ke liye ek external Telethon bridge server chahiye.
          Uska chat-member account session wahan hi rehta hai — is app me sirf bridge ka URL aur key save hoti hai.
        </p>

        <div>
          <label className="text-xs text-slate-500 mb-1.5 block flex items-center gap-1.5"><Link2 className="w-3.5 h-3.5" /> Bridge URL</label>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-bridge-host.example.com"
            className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-sky-500/60"
          />
        </div>

        <div>
          <label className="text-xs text-slate-500 mb-1.5 block flex items-center gap-1.5"><KeyRound className="w-3.5 h-3.5" /> Bridge Key</label>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={cfg?.key_set ? "Saved — badalna ho to nayi key daalo" : "Bridge par set BRIDGE_KEY"}
            className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-sky-500/60"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="w-4 h-4 accent-sky-500"
          />
          Unlock page par in-browser playback chalu rakho
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            onClick={save}
            disabled={!!busy || !url.trim()}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-sm font-medium rounded-xl px-4 py-2.5 disabled:opacity-50 transition-all"
          >
            {busy === "save" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
          </button>
          <button
            onClick={test}
            disabled={!!busy || !cfg?.configured}
            className="inline-flex items-center gap-2 text-sm text-sky-300 border border-sky-500/30 rounded-xl px-4 py-2.5 hover:bg-sky-500/10 disabled:opacity-40"
          >
            {busy === "test" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />} Test Connection
          </button>
        </div>

        {message && (
          <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>
        )}

        {cfg?.last_checked_at && (
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            {healthy ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 text-rose-400" />}
            Last check: {new Date(cfg.last_checked_at).toLocaleString()}
          </div>
        )}
        {cfg?.last_error && !healthy && (
          <p className="text-[11px] text-rose-300/80 font-mono break-all">{cfg.last_error}</p>
        )}
      </div>

      <div className="text-xs text-slate-500 leading-relaxed border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-1.5 [overflow-wrap:anywhere]">
        <p className="font-medium text-slate-400">Bridge server par ye do endpoints chahiye</p>
        <p className="text-slate-400">Ready-made bridge code repo ke <span className="font-mono text-slate-300">bridge/</span> folder me hai — Render par deploy karke yahan URL + key daal do.</p>
        <p><span className="font-mono text-slate-300">GET /health</span> → <span className="font-mono">{`{ "ok": true, "account": "@username" }`}</span></p>
        <p><span className="font-mono text-slate-300">POST /stream</span> → body <span className="font-mono">{`{ chat_id, message_id }`}</span>, reply <span className="font-mono">{'{ "url": "https://..." }'}</span></p>
        <p>Dono requests me header <span className="font-mono text-slate-300">X-Bridge-Key</span> aayega — isi key ko yahan save karo. Stream URL short-lived rakho.</p>
        <p>Bridge me wahi Telegram account login hona chahiye jo aapke private channels me joined hai; Telegram API ID/hash aur session string sirf bridge server par rakho.</p>
        <p>Bridge error me ho to playback band ho jata hai — Telegram delivery phir bhi chalti rehti hai. Connection theek hone par yahan <b>Test Connection</b> dabao.</p>
      </div>
    </div>
  );
}