import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Save, Link2, KeyRound, CheckCircle2, XCircle, Activity, Bot, RefreshCw } from "lucide-react";

export default function AdminFilebot() {
  const [cfg, setCfg] = useState(null);
  const [url, setUrl] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);

  const apply = (d) => {
    if (!d || d.error) return;
    setCfg(d);
    setUrl(d.filebot_url || "");
    setToken("");
  };

  const load = async () => {
    try {
      const res = await base44.functions.invoke("bridgeConfig", { action: "get" });
      apply(res.data);
    } catch (e) {
      setMessage({ ok: false, text: "Filebot settings load nahi hui." });
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!url.trim()) return;
    setBusy("save");
    setMessage(null);
    try {
      const res = await base44.functions.invoke("bridgeConfig", {
        action: "filebot_save",
        filebot_url: url.trim(),
        filebot_token: token.trim(),
      });
      if (res.data.error) {
        setMessage({ ok: false, text: res.data.error === "filebot_token_required" ? "Pehli baar save karte waqt bot token bhi daalo." : "URL sahi nahi hai (https://...)." });
      } else {
        apply(res.data);
        setMessage({ ok: true, text: "Filebot service save ho gayi — ab Test dabao." });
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
      const res = await base44.functions.invoke("bridgeConfig", { action: "filebot_test" });
      apply(res.data);
      if (res.data.filebot_status === "ok") {
        setMessage({ ok: true, text: `Filebot connected${res.data.filebot_username ? ` — ${res.data.filebot_username}` : ""}` });
      } else {
        setMessage({ ok: false, text: res.data.filebot_error || "Filebot se connect nahi hua." });
      }
    } catch (e) {
      setMessage({ ok: false, text: "Test fail — URL aur token check karo." });
    }
    setBusy("");
  };

  const status = cfg?.filebot_status;
  const channels = cfg?.filebot_channels || [];

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold flex items-center gap-2"><Bot className="w-4 h-4 text-emerald-400" /> Filebot service (Heroku)</h2>
        <span className={`text-[10px] font-semibold uppercase tracking-wide rounded-full px-2.5 py-1 border ${
          status === "ok"
            ? "text-emerald-300 bg-emerald-500/10 border-emerald-500/30"
            : status === "error" || status === "no_stream"
              ? "text-rose-300 bg-rose-500/10 border-rose-500/30"
              : "text-slate-400 bg-slate-800/60 border-slate-700"
        }`}>
          {status === "ok" ? "Connected" : status ? "Error" : cfg?.filebot_configured ? "Not tested" : "Not set"}
        </span>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Heroku par chalta aapka filebot yahan se jud jayega. Sirf URL aur bot token yahan daalna hai — token server par
        save hota hai, browser me kabhi nahi jata. Stream link banane ke liye us deployment me stream API
        (<span className="font-mono">/health</span> + <span className="font-mono">/stream</span>) hona chahiye.
      </p>

      <div>
        <label className="text-xs text-slate-500 mb-1.5 flex items-center gap-1.5"><Link2 className="w-3.5 h-3.5" /> Heroku URL</label>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://filebot-xxxx.herokuapp.com"
          className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-emerald-500/60"
        />
      </div>

      <div>
        <label className="text-xs text-slate-500 mb-1.5 flex items-center gap-1.5"><KeyRound className="w-3.5 h-3.5" /> Bot token</label>
        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder={cfg?.filebot_token_set ? "Saved — badalna ho to naya token daalo" : "BotFather ka token"}
          className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:border-emerald-500/60"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={save}
          disabled={!!busy || !url.trim()}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-medium rounded-xl px-4 py-2.5 disabled:opacity-50"
        >
          {busy === "save" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
        </button>
        <button
          onClick={test}
          disabled={!!busy || !cfg?.filebot_configured}
          className="inline-flex items-center gap-2 text-sm text-emerald-300 border border-emerald-500/30 rounded-xl px-4 py-2.5 hover:bg-emerald-500/10 disabled:opacity-40"
        >
          {busy === "test" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />} Test service
        </button>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 px-2"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {message && <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>}
      {!message && cfg?.filebot_error && <p className="text-xs text-rose-300/80 leading-relaxed">{cfg.filebot_error}</p>}

      {channels.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-800 pt-3">
          <p className="text-[11px] text-slate-500">Channel access</p>
          {channels.map((ch) => (
            <div key={ch.chat_id} className="flex items-start gap-2 text-[11px]">
              {ch.ok ? <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" /> : <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-400" />}
              <span className="text-slate-400 break-all">
                {ch.title || ch.chat_id}
                {!ch.ok && <span className="text-rose-300/80"> — bot ko is channel me add karo ({ch.error})</span>}
              </span>
            </div>
          ))}
        </div>
      )}

      {cfg?.filebot_checked_at && (
        <p className="text-[11px] text-slate-600">Last check: {new Date(cfg.filebot_checked_at).toLocaleString()}</p>
      )}
    </div>
  );
}