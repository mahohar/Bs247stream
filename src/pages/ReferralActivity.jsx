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
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <header className="flex items-center justify-between py-5 border-b border-stone-200">
          <Link
            to="/referral-dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-stone-600 transition-colors hover:text-stone-900"
          >
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
          <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight">
            <Sparkles className="h-4 w-4" /> TeleFilter
          </span>
        </header>

        <section className="pb-8 pt-12 sm:pt-14">
          <h1 className="text-[2rem] font-semibold leading-[1.1] tracking-tight sm:text-4xl">Rewards activity</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-stone-600">
            Every friend who completed their first unlock. Names are replaced with anonymous labels to keep
            your friends' identities private.
          </p>
        </section>

        {data && (
          <div className="mb-5 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3">
              <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-stone-500">
                <Check className="h-3 w-3" /> Completed
              </p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{data.completed || 0}</p>
            </div>
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3">
              <p className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-emerald-700">
                <Ticket className="h-3 w-3" /> Credits available
              </p>
              <p className="mt-1 text-xl font-semibold tracking-tight text-emerald-800">{data.balance || 0}</p>
            </div>
          </div>
        )}

        {!data && !failed ? (
          <div className="flex justify-center rounded-3xl border border-stone-200 bg-white py-16">
            <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
          </div>
        ) : failed ? (
          <p className="rounded-3xl border border-dashed border-stone-300 py-12 text-center text-sm text-stone-500">
            Could not load your activity. Please refresh the page.
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 py-14 text-center">
            <Gift className="mx-auto h-6 w-6 text-stone-400" />
            <p className="mt-3 text-sm font-medium text-stone-700">No completed referrals yet</p>
            <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-stone-500">
              Share your link — a friend appears here once they finish their first unlock.
            </p>
            <Link
              to="/referral-dashboard"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2.5 text-xs font-semibold text-stone-50 transition-colors hover:bg-stone-800"
            >
              Get my referral link
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-stone-200 overflow-hidden rounded-3xl border border-stone-300 bg-white">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-stone-100 text-[11px] font-bold uppercase text-stone-600">
                  {item.alias?.slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-900">{item.alias}</p>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    First unlock completed · {item.date ? new Date(item.date).toLocaleDateString() : "—"}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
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