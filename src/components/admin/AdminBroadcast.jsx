import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Megaphone, AlertTriangle, Send } from "lucide-react";

export default function AdminBroadcast() {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState(null);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("broadcastSend", { text: text.trim() });
      setMessage({ ok: true, text: `Broadcast started — it will be sent to ${res.data.sent_to} users (in the background).` });
      setText("");
    } catch (e) {
      const msg = e?.response?.data?.error;
      setMessage({ ok: false, text: msg === "Forbidden" ? "Only an admin can send a broadcast." : "Broadcast failed — please try again." });
    }
    setSending(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base"><Megaphone className="w-4 h-4 shrink-0 text-sky-400" /> Broadcast to all bot users</h2>
        <p className="text-xs text-slate-500 -mt-2">The message goes to every registered user of the bot. HTML is supported (&lt;b&gt;, &lt;i&gt;).</p>
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="🎉 Double upload today! New movies are on the channel — search now!"
          className="w-full bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:border-sky-500/60"
        />
        <button
          onClick={send}
          disabled={sending || !text.trim()}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-medium rounded-xl px-6 py-3 disabled:opacity-50 transition-all"
        >
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send Broadcast
        </button>
        {message && <p className={`text-sm ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>{message.text}</p>}
      </div>

      <div className="flex items-start gap-3 bg-amber-500/5 border border-amber-500/25 rounded-2xl p-5">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-200/80 leading-relaxed">
          Because of Telegram rate limits messages go out in batches — with a large user base a full broadcast can take a while.
        </p>
      </div>
    </div>
  );
}