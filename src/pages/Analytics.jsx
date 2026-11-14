import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Users, Unlock, Coins, MousePointerClick, CalendarDays, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AdminGate from "@/components/AdminGate";
import VisitorsChart from "@/components/analytics/VisitorsChart";
import UnlockChart from "@/components/analytics/UnlockChart";
import LiveNowCard from "@/components/analytics/LiveNowCard";
import TopPagesCard from "@/components/analytics/TopPagesCard";

const CARD = "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5";
const RANGES = [7, 14, 30];

export default function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reloading, setReloading] = useState(false);

  const load = (range = days) => {
    setReloading(true);
    base44.functions
      .invoke("siteAnalytics", { action: "stats", days: range })
      .then((res) => {
        setData(res.data || {});
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setReloading(false));
  };

  useEffect(() => {
    load(days);
  }, [days]);

  const totals = data?.totals;
  const series = data?.series || [];
  const today = series.length ? series[series.length - 1] : null;

  const cards = [
    {
      label: "Visitors today",
      value: today ? today.visitors : "—",
      hint: today ? `${today.unlocked} unlocks completed today` : "",
      icon: CalendarDays,
      tone: "text-indigo-300 border-indigo-500/30 bg-indigo-500/10",
    },
    {
      label: "Unique visitors",
      value: totals?.visitors_unique ?? "—",
      hint: totals ? `${totals.visits ?? 0} total visits counted` : "",
      icon: Users,
      tone: "text-sky-300 border-sky-500/30 bg-sky-500/10",
    },
    {
      label: "Unlock success",
      value: totals ? `${totals.unlock_rate ?? 0}%` : "—",
      hint: totals ? `${totals.unlock_done ?? 0} completed of ${(totals.unlock_done ?? 0) + (totals.unlock_attempts ?? 0)} started` : "",
      icon: Unlock,
      tone: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
    },
    {
      label: "Credits earned",
      value: totals?.earn_credits ?? "—",
      hint: totals ? "credits users earned from offers" : "",
      icon: Coins,
      tone: "text-amber-300 border-amber-500/30 bg-amber-500/10",
    },
    {
      label: "Ad CTR",
      value: totals ? `${totals.ad_ctr ?? 0}%` : "—",
      hint: totals ? `${totals.ad_impressions ?? 0} views · ${totals.ad_clicks ?? 0} clicks` : "",
      icon: MousePointerClick,
      tone: "text-rose-300 border-rose-500/30 bg-rose-500/10",
    },
  ];

  return (
    <AdminGate>
      <div className="min-h-screen bg-background text-foreground">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-sky-500/10 blur-[120px]" />
          <div className="absolute top-1/2 -right-40 h-[26rem] w-[26rem] rounded-full bg-indigo-600/10 blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition-colors hover:text-slate-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Admin panel
              </Link>
              <h1 className="mt-2 inline-flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
                <BarChart3 className="h-5 w-5 text-sky-400" /> Analytics overview
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Last {days} days · admin only
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-full border border-slate-800 p-1">
                {RANGES.map((r) => (
                  <button
                    key={r}
                    onClick={() => setDays(r)}
                    className={`rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                      days === r ? "bg-slate-800 text-slate-100" : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    {r}d
                  </button>
                ))}
              </div>
              <button
                onClick={() => load(days)}
                disabled={reloading}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-3.5 py-2 text-xs text-slate-300 transition-colors hover:border-slate-600 disabled:opacity-50"
              >
                {reloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Refresh
              </button>
            </div>
          </div>

          {failed && (
            <p className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              Analytics could not be loaded. Please try again.
            </p>
          )}

          <div className="mb-3">
            <LiveNowCard />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c) => (
              <div key={c.label} className={CARD}>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] ${c.tone}`}>
                  <c.icon className="h-3 w-3" /> {c.label}
                </span>
                {!data && !failed ? (
                  <div className="mt-3 h-8 w-20 animate-pulse rounded bg-slate-800" />
                ) : (
                  <p className="mt-3 text-3xl font-bold tracking-tight">{c.value}</p>
                )}
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{c.hint}</p>
              </div>
            ))}
          </div>

          {totals?.visitors_truncated && (
            <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-[11px] text-amber-200">
              Visitor count is approximate for this range — too many browsers to count exactly.
            </p>
          )}

          <div className="mt-4 grid gap-3">
            {data ? (
              <>
                <VisitorsChart series={series} subtitle={`${totals?.visits ?? 0} visits`} />
                <UnlockChart series={series} subtitle={`${totals?.unlock_rate ?? 0}% success`} />
              </>
            ) : (
              [0, 1, 2].map((i) => (
                <div key={i} className="h-[280px] animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50" />
              ))
            )}
          </div>

          <div className="mt-4">
            <TopPagesCard pages={data?.top_pages} loading={!data && !failed} />
          </div>

          <div className={`${CARD} mt-4`}>
            <h2 className="text-sm font-semibold">How these numbers are counted</h2>
            <ul className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-slate-400">
              <li>· Every browser gets a random first-party id and one record per day, so daily visitors are unique.</li>
              <li>· An unlock counts as completed only when the unlock request is marked complete after its timers.</li>
              <li>· Ad views count once per visitor session; clicks are counted for image banners only.</li>
            </ul>
          </div>
        </div>
      </div>
    </AdminGate>
  );
}