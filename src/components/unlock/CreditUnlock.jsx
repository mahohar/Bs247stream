import { useEffect, useState } from "react";
import { Ticket, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function CreditUnlock({ token, onUnlocked }) {
  const [credits, setCredits] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    base44.functions
      .invoke("referral", { action: "me" })
      .then((res) => {
        const d = res.data || {};
        setCredits(d.logged_in ? d.balance || 0 : 0);
      })
      .catch(() => {});
  }, []);

  if (credits < 1) return null;

  const claim = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("referral", { action: "claim", token });
      if (res.data?.ok) onUnlocked();
      else setError("Could not use the credit. Please use the normal unlock below.");
    } catch (e) {
      setError("Could not use the credit. Please use the normal unlock below.");
    }
    setBusy(false);
  };

  return (
    <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4">
      <div className="flex items-start gap-2.5">
        <span className="w-9 h-9 shrink-0 rounded-xl bg-emerald-600 flex items-center justify-center">
          <Ticket className="w-4 h-4 text-white" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-emerald-900">
            You have {credits} free unlock{credits > 1 ? "s" : ""}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-800/80">
            Earned from friends who joined with your link. Use one now and skip both sponsor stages.
          </p>
          <button
            onClick={claim}
            disabled={busy}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 hover:bg-emerald-800 disabled:opacity-60 transition-colors"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ticket className="w-3.5 h-3.5" />}
            Use 1 free unlock
          </button>
          {error && <p className="mt-2 text-[11px] text-rose-700">{error}</p>}
        </div>
      </div>
    </div>
  );
}