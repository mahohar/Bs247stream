import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Link2, ArrowRight, AlertCircle } from "lucide-react";

// Paste the bot's unlock link to open the unlock page directly
export default function ShortenBar({ botUsername = "" }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    setError("");
    const raw = value.trim();
    if (!raw) { setError("Paste the unlock link you received from the bot."); return; }

    let token = "";
    try {
      const url = new URL(raw);
      token = url.searchParams.get("token") || "";
      if (!token) {
        const m = url.pathname.match(/\/unlock\/([A-Za-z0-9-]{8,})/);
        token = m ? m[1] : "";
      }
    } catch (err) {
      // a bare token works too
      if (/^[A-Za-z0-9-]{16,}$/.test(raw)) token = raw;
    }

    if (!token) { setError("This does not look like a valid unlock link. Paste the full link from the bot."); return; }
    navigate(`/unlock?token=${encodeURIComponent(token)}`);
  };

  return (
    <div className="w-full">
      <form
        onSubmit={submit}
        className="flex flex-col sm:flex-row gap-2.5 bg-white border border-stone-300 rounded-2xl p-2.5 shadow-[0_18px_40px_-24px_rgba(28,25,23,0.45)]"
      >
        <div className="flex items-center gap-2.5 flex-1 px-2.5">
          <Link2 className="w-4 h-4 text-stone-400 shrink-0" />
          <input
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(""); }}
            placeholder="Paste the unlock link from the bot here…"
            className="w-full bg-transparent text-[15px] text-stone-900 placeholder:text-stone-400 outline-none py-2.5"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-stone-50 text-sm font-semibold rounded-xl px-6 py-3 transition-colors"
        >
          Unlock <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {error ? (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-700">
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </p>
      ) : (
        <p className="mt-2.5 text-xs text-stone-500">
          {botUsername ? (
            <>
              No link yet?{" "}
              <a href={`https://t.me/${botUsername}`} target="_blank" rel="noopener noreferrer" className="text-stone-900 underline underline-offset-2">
                @{botUsername}
              </a>{" "}
              search for the file — the bot will send you the link.
            </>
          ) : (
            "No link yet? Search for the file on the Telegram bot — it will send you the link."
          )}
        </p>
      )}
    </div>
  );
}