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
        className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5 backdrop-blur-xl transition-shadow focus-within:border-primary/40 focus-within:shadow-neon sm:flex-row"
      >
        <div className="flex flex-1 items-center gap-2.5 px-2.5">
          <Link2 className="h-4 w-4 shrink-0 text-primary" />
          <input
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(""); }}
            placeholder="Paste the unlock link from the bot here…"
            className="w-full bg-transparent py-2.5 text-[15px] text-foreground placeholder:text-muted-foreground/70 outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
        >
          Unlock <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {error ? (
        <p className="mt-2.5 flex items-center gap-1.5 text-xs text-rose-300">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      ) : (
        <p className="mt-2.5 text-xs text-muted-foreground">
          {botUsername ? (
            <>
              No link yet?{" "}
              <a href={`https://t.me/${botUsername}`} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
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