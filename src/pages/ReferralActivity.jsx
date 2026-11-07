import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gift, ArrowLeft, Loader2, Check, Sparkles, Ticket } from "lucide-react";
import { base44 } from "@/api/base44Client";
import SiteFooter from "@/components/SiteFooter";

export default function ReferralActivity() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke("referral", { action: "activity" })
      .then((res) => alive && setData(res.data || {}))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  const items = data?.items || [];

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <header className="flex items-center justify-between py-4 border-b border-white/[0.07]">
          <Link
            to="/referral-dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
          <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight">
            <Sparkles className="h-4 w-4 text-primary" /> TeleFilter
          </span>
        </header>

        <section className="pb-8 pt-12 sm:pt-14">
          <h1 className="text-[2rem] font-semibold leading-[1.1] tracking-tight sm:text-4xl">Rewards <span className="neon-gradient-text">activity</span></h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            Every friend who completed their first unlock. Names are replaced with anonymous labels to keep
            your friends' identities private.
          </p>
        </section>

        {data && (
          <div className="mb-5 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3">
              <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                <Check className="h-3 w-3" /> Completed
              </p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{data.completed || 0}</p>
            </div>
            <div className="rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3">
              <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-primary">
                <Ticket className="h-3 w-3" /> Credits available
              </p>
              <p className="mt-1 text-xl font-semibold tracking-tight text-primary">{data.balance || 0}</p>
            </div>
          </div>
        )}

        {!data && !failed ? (
          <div className="flex justify-center rounded-3xl border border-white/[0.07] bg-white/[0.03] py-16">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : failed ? (
          <p className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center text-sm text-muted-foreground">
            Could not load your activity. Please refresh the page.
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] py-14 text-center">
            <Gift className="mx-auto h-6 w-6 text-primary/70" />
            <p className="mt-3 text-sm font-medium text-foreground/80">No completed referrals yet</p>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Share your link — a friend appears here once they finish their first unlock.
            </p>
            <Link
              to="/referral-dashboard"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
            >
              Get my referral link
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.07] overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-[11px] font-bold uppercase text-primary">
                  {item.alias?.slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{item.alias}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    First unlock completed · {item.date ? new Date(item.date).toLocaleDateString() : "—"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  +{item.amount || 1} credit{(item.amount || 1) > 1 ? "s" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="pb-16" />
      </div>

      <SiteFooter />
    </div>
  );
}