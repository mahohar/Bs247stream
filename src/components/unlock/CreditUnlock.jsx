import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Ticket, Loader2, Coins } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { ensureIdentity, setCachedCredits } from "@/lib/deviceIdentity";

// Credits browser identity ke hote hain — login ki zarurat nahi.
export default function CreditUnlock({ token, onUnlocked }) {
  const [credits, setCredits] = useState(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const identity = await ensureIdentity();
        const res = await base44.functions.invoke("credits", {
          action: "me",
          device_id: identity.device_id,
        });
        setCredits(Number(res.data?.credits) || 0);
      } catch (e) {
        setError("");
      }
      setReady(true);
    })();
  }, []);

  const claim = async () => {
    setBusy(true);
    setError("");
    try {
      const identity = await ensureIdentity();
      const res = await base44.functions.invoke("credits", {
        action: "claim",
        token,
        device_id: identity.device_id,
      });
      const d = res.data || {};
      if (d.ok) {
        setCachedCredits(d.credits);
        onUnlocked();
      } else if (d.error === "no_credits") {
        setCredits(0);
        setError("You are out of credits. Earn one on the Earn page.");
      } else {
        setError("Could not use the credit. Please use the normal unlock below.");
      }
    } catch (e) {
      setError("Could not use the credit. Please use the normal unlock below.");
    }
    setBusy(false);
  };

  if (!ready) return null;

  if (credits >= 1) {
    return (
      <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4">
        <div className="flex items-start gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-600">
            <Ticket className="h-4 w-4 text-white" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-emerald-200">
              You have {credits} unlock credit{credits > 1 ? "s" : ""}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-200/80">
              Use one credit and skip both sponsor stages — it works for playback and downloads.
            </p>
            <button
              onClick={claim}
              disabled={busy}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ticket className="h-3.5 w-3.5" />}
              Use 1 credit
            </button>
            {error && <p className="mt-2 text-[11px] text-rose-300">{error}</p>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-primary">
          <Coins className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Skip the ads with credits</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            No credits yet — earn one with a single offer and use it on any unlock.
          </p>
        </div>
        <Link
          to="/earn"
          className="shrink-0 rounded-full border border-primary/40 bg-primary/10 px-3.5 py-2 text-[11px] font-semibold text-primary"
        >
          Earn
        </Link>
      </div>
    </div>
  );
}