import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gift, Copy, Check, Ticket, Users, Sparkles } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { maskedShareUrl, plainShareUrl } from "@/lib/shareLink";
import { useAuth } from "@/lib/AuthContext";

export default function ReferralCard() {
  const { user } = useAuth();
  const [state, setState] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    base44.functions
      .invoke("referral", { action: "me" })
      .then((res) => {
        if (!cancelled) setState(res.data || {});
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const [masked, setMasked] = useState("");

  useEffect(() => {
    if (!state?.code) return;
    let alive = true;
    maskedShareUrl(`/stream?ref=${state.code}`).then((u) => alive && setMasked(u));
    return () => {
      alive = false;
    };
  }, [state?.code]);

  if (!state || state.enabled === false) return null;

  const amount = state.reward_amount || 1;
  const link = state.code ? masked || plainShareUrl(`/stream?ref=${state.code}`) : "";

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {}
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900/70 to-slate-950 p-5 sm:p-7">
      <div className="absolute -top-16 -right-10 w-56 h-56 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
          <Gift className="w-3 h-3" /> Invite & earn
        </span>

        <h2 className="mt-3 text-lg sm:text-2xl font-bold tracking-tight">
          Invite a friend, earn {amount} free unlock{amount > 1 ? "s" : ""}
        </h2>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-400 leading-relaxed max-w-lg">
          Share your link. Your friend gets their first unlock the normal way, and once it completes you
          get {amount} free unlock{amount > 1 ? "s" : ""} — no sponsor links needed for those.
        </p>

        {!state.logged_in ? (
          <Link
            to="/login"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white text-slate-900 text-xs sm:text-sm font-semibold px-4 py-2.5 hover:bg-slate-100 transition-colors"
          >
            <Sparkles className="w-4 h-4" /> Sign in to get your link
          </Link>
        ) : (
          <>
            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              <div className="flex-1 min-w-0 rounded-xl border border-slate-700 bg-slate-950/60 px-3.5 py-2.5">
                <p className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Your link</p>
                <p className="mt-0.5 truncate text-xs sm:text-sm text-slate-200">{link}</p>
              </div>
              <button
                onClick={copy}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 hover:from-sky-400 hover:to-indigo-400 transition-colors shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5">
                <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                  <Users className="w-3 h-3" /> Invited
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-100">{state.invited || 0}</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2.5">
                <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                  <Check className="w-3 h-3" /> Completed
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-100">{state.completed || 0}</p>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5">
                <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-emerald-300/80">
                  <Ticket className="w-3 h-3" /> Credits
                </p>
                <p className="mt-0.5 text-lg font-bold text-emerald-300">{state.balance || 0}</p>
              </div>
            </div>

            {state.referred_by_status === "pending" && (
              <p className="mt-3 text-[11px] text-amber-300/80">
                You joined through a friend's link — they get their reward after your first unlock.
              </p>
            )}
            {state.balance > 0 && (
              <p className="mt-3 text-[11px] text-slate-500">
                Open any unlock link and press “Use 1 free unlock” to skip both sponsor stages.
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}