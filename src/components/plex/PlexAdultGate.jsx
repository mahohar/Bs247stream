import { useState } from "react";
import { Link } from "react-router-dom";
import { Moon, ShieldAlert } from "lucide-react";

// 18+ sections ke liye device-level confirmation
export default function PlexAdultGate({ title = "Midnight", children }) {
  const [ok, setOk] = useState(() => {
    try {
      return localStorage.getItem("plex_18") === "1";
    } catch (e) {
      return false;
    }
  });

  const accept = () => {
    try {
      localStorage.setItem("plex_18", "1");
    } catch (e) {}
    setOk(true);
  };

  if (ok) return children;

  return (
    <div className="mx-auto max-w-md py-16">
      <div className="neon-card p-6 text-center sm:p-8">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/25 to-accent/25 text-primary">
          <Moon className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          This section contains adult-only titles. Continue only if you are 18 or older and it is legal where
          you live.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button
            onClick={accept}
            className="rounded-full bg-gradient-to-r from-primary to-accent px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            I am 18 or older
          </button>
          <Link
            to="/plex"
            className="rounded-full border border-white/10 px-5 py-2.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
          >
            Take me back
          </Link>
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldAlert className="h-3 w-3" /> Stored only on this device
        </p>
      </div>
    </div>
  );
}