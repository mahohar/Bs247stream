import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, ShieldCheck, ShieldAlert, Loader2 } from "lucide-react";

export default function CloneChannels({ clone }) {
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const channels = clone.channels || [];
  const addLink = clone.bot_username ? `https://t.me/${clone.bot_username}?startchannel=1` : "";

  const check = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("cloneBot", { action: "channel_access", public_id: clone.public_id });
      if (res.data.error) setError(res.data.error);
      setRows(res.data.channel_access || []);
    } catch (e) {
      setError(e?.response?.data?.error || "Check fail hua.");
    }
    setBusy(false);
  };

  return (
    <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-medium text-slate-200">Channel access</div>
        <button
          onClick={check}
          disabled={busy || !clone.token_set}
          className="inline-flex items-center gap-1.5 text-[11px] border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-300 hover:border-slate-500 disabled:opacity-40"
        >
          {busy && <Loader2 className="w-3 h-3 animate-spin" />} Check karo
        </button>
      </div>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Telegram file bhejne ke liye clone bot us channel me admin hona chahiye. Neeche se ek tap me add karo — jis channel
        me add nahi hai, waha bhi file stream/download link se chalti rahegi.
      </p>

      {addLink && clone.token_set && (
        <a
          href={addLink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-sky-500/10 border border-sky-500/30 text-sky-300 rounded-lg px-2.5 py-1.5 hover:bg-sky-500/20"
        >
          <Plus className="w-3.5 h-3.5" /> Bot ko channel me add karo
        </a>
      )}

      {error && <p className="text-[11px] text-rose-400">{error}</p>}

      {rows && (
        <div className="space-y-1">
          {rows.length === 0 && (
            <p className="text-[11px] text-slate-500">Abhi koi channel list me nahi — bot ko add karte hi yahan aa jayega.</p>
          )}
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-slate-300">{r.title}</span>
              <span className={`shrink-0 inline-flex items-center gap-1 ${r.ok ? "text-emerald-400" : "text-rose-400"}`}>
                {r.ok ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                {r.ok ? "admin" : "add nahi hai"}
              </span>
            </div>
          ))}
        </div>
      )}

      {!rows && channels.length > 0 && (
        <p className="text-[11px] text-slate-600">{channels.length} channel list me hain — status dekhne ke liye "Check karo" dabao.</p>
      )}
    </div>
  );
}