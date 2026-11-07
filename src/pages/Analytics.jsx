import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, Users, Unlock, GitBranch, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AdminGate from "@/components/AdminGate";

const CARD = "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5";

export default function Analytics() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reloading, setReloading] = useState(false);

  const load = () => {
    setReloading(true);
    base44.functions
      .invoke("siteAnalytics", { action: "stats" })
      .then((res) => {
        setData(res.data || {});
        setFailed(false);
      })
      .catch(() => setFailed(true))
      .finally(() => setReloading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const cards = [
    {
      label: "Unique browsers",
      value: data?.visitors ?? "—",
      hint: "Distinct browsers that opened the site in the last 30 days",
      icon: Users,
      tone: "text-sky-300 border-sky-500/30 bg-sky-500/10",
    },
    {
      label: "Successful unlocks",
      value: data?.unlocks ?? "—",
      hint: "Unlock requests completed in the last 30 days",
      icon: Unlock,
      tone: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10",
    },
    {
      label: "Referral conversion",
      value: data ? `${data.rate ?? 0}%` : "—",
      hint: data ? `${data.completed ?? 0} of ${data.referrals ?? 0} invited friends completed a first unlock` : "",
      icon: GitBranch,
      tone: "text-indigo-300 border-indigo-500/30 bg-indigo-500/10",
    },
  ];

  return (
    <AdminGate>
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <div className="fixed inset-0 pointer-events-none">
          <div className="absolute -top-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-sky-500/10 blur-[120px]" />
          <div className="absolute top-1/2 -right-40 h-[26rem] w-[26rem] rounded-full bg-indigo-600/10 blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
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
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">Last 30 days · hidden admin page</p>
            </div>
            <button
              onClick={load}
              disabled={reloading}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-3.5 py-2 text-xs text-slate-300 transition-colors hover:border-slate-600 disabled:opacity-50"
            >
              {reloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Refresh
            </button>
          </div>

          {failed && (
            <p className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              Analytics could not be loaded. Please try again.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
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

          <div className={`${CARD} mt-4`}>
            <h2 className="text-sm font-semibold">How these numbers are counted</h2>
            <ul className="mt-2.5 space-y-1.5 text-[11px] leading-relaxed text-slate-400">
              <li>· Unique browsers get a random first-party identifier, so one visitor is counted once.</li>
              <li>· An unlock counts when an unlock request is marked complete.</li>
              <li>· Conversion compares completed referrals against friends invited in the same 30 days.</li>
            </ul>
          </div>
        </div>
      </div>
    </AdminGate>
  );
}