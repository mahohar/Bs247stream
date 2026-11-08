import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gift, Copy, Check, Ticket, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";

export default function PlexReferral() {
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    base44.functions
      .invoke("referral", { action: "me" })
      .then((res) => setData(res.data || {}))
      .catch(() => setData({}));
  }, []);

  if (!data) return null;

  if (!data.logged_in) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.07] px-4 py-3.5">
        <p className="inline-flex items-center gap-2 text-xs text-foreground/90">
          <Gift className="h-4 w-4 text-emerald-300" /> Invite friends and skip sponsor stages — free unlocks.
        </p>
        <Link
          to="/login"
          className="rounded-xl bg-emerald-500 px-3.5 py-2 text-[11px] font-semibold text-emerald-950"
        >
          Login to earn
        </Link>
      </div>
    );
  }

  const link = `${window.location.origin}/stream?ref=${data.code || ""}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {}
  };

  return (
    <div className="grid gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.06] p-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="min-w-0">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
          <Gift className="h-3.5 w-3.5" /> Referral program
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Each friend who unlocks once gives you <b className="text-foreground/90">{data.reward_amount || 1} free unlock</b>. Use credits to skip both stages.
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <code className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-foreground">
            {data.code}
          </code>
          <button
            onClick={copy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:border-emerald-400/40 hover:text-emerald-300"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "Copied" : "Copy invite link"}
          </button>
          <Link
            to="/referral-dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:border-emerald-400/40 hover:text-emerald-300"
          >
            <Users className="h-3 w-3" /> Dashboard
          </Link>
        </div>
      </div>

      <div className="flex gap-2 sm:justify-end">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-center">
          <p className="text-base font-bold tabular-nums text-emerald-300">{data.balance || 0}</p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Credits</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-center">
          <p className="text-base font-bold tabular-nums text-foreground">{data.completed || 0}</p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Joined</p>
        </div>
        <div className="grid place-items-center rounded-xl border border-white/10 bg-white/[0.04] px-3">
          <Ticket className="h-4 w-4 text-emerald-300" />
        </div>
      </div>
    </div>
  );
}