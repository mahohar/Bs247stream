import { useState } from "react";
import { Ticket, Loader2, Check, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { normalizeRefCode } from "@/lib/referralCode";

const ERRORS = {
  invalid: "Ye code sahi nahi hai. Dobara check karo.",
  self: "Apna hi referral code use nahi kar sakte.",
  already: "Tumhara referral pehle se kisi dost ke saath juda hai.",
  disabled: "Referral program abhi band hai.",
  login_required: "Pehle login karo, phir code apply karo.",
};

// Signed-in user apna referral code yahan daal sakta hai (ek hi baar bind hota hai)
export default function JoinCodeCard({ status = "", enabled = true, onJoined }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(status === "pending" || status === "completed");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const value = normalizeRefCode(code);
    if (value.length < 4) {
      setError("Code kam se kam 4 characters ka hota hai.");
      return;
    }
    setBusy(true);
    try {
      const res = await base44.functions.invoke("referral", { action: "join", code: value });
      const result = res.data?.status || "";
      if (result === "joined") {
        setDone(true);
        onJoined?.();
      } else if (result === "already") {
        setDone(true);
        onJoined?.();
      } else if (res.data?.error) {
        setError(ERRORS[res.data.error] || "Code apply nahi hua. Dobara try karo.");
      } else {
        setError(ERRORS[result] || "Code apply nahi hua. Dobara try karo.");
      }
    } catch (err) {
      setError(ERRORS[err?.response?.data?.error] || "Code apply nahi hua. Dobara try karo.");
    }
    setBusy(false);
  };

  return (
    <section className="neon-panel p-5">
      <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        <Ticket className="h-3 w-3 text-primary" /> Referral code
      </p>

      {done ? (
        <p className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-3 text-[11px] leading-relaxed text-emerald-200">
          Tumhara referral jud gaya. Reward tumhare dost ko tumhare pehle successful unlock par milega.
        </p>
      ) : !enabled ? (
        <p className="mt-3 text-[11px] text-muted-foreground">Referral program abhi band hai.</p>
      ) : (
        <form onSubmit={submit} className="mt-3">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Dost se mila code yahan daalo — credit unke pehle unlock par release hota hai.
          </p>
          <div className="mt-2.5 flex gap-2">
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                setError("");
              }}
              placeholder="CODE"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 font-mono text-sm uppercase tracking-[0.12em] text-foreground placeholder:text-muted-foreground/60 focus:border-primary/50 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.02] disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              Apply
            </button>
          </div>
          {error && (
            <p className="mt-2 inline-flex items-start gap-1.5 text-[11px] leading-relaxed text-destructive">
              <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" /> {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}