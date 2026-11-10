import { useState } from "react";
import { Ticket, Loader2, Check, AlertCircle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { normalizeRefCode } from "@/lib/referralCode";

const ERRORS = {
  invalid: "That code is not valid. Please check it and try again.",
  self: "You cannot use your own referral code.",
  already: "Your account is already linked to a friend's referral.",
  disabled: "The referral program is paused right now.",
  login_required: "Please log in first, then apply the code.",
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
      setError("A referral code is at least 4 characters long.");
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
        setError(ERRORS[res.data.error] || "The code could not be applied. Please try again.");
      } else {
        setError(ERRORS[result] || "The code could not be applied. Please try again.");
      }
    } catch (err) {
      setError(ERRORS[err?.response?.data?.error] || "The code could not be applied. Please try again.");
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
          Your referral is linked. Your friend's reward is released after your first successful unlock.
        </p>
      ) : !enabled ? (
        <p className="mt-3 text-[11px] text-muted-foreground">The referral program is paused right now.</p>
      ) : (
        <form onSubmit={submit} className="mt-3">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Enter the code a friend shared with you — their credit is released after your first unlock.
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