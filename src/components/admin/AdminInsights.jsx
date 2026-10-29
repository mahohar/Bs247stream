import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, RefreshCw, TrendingUp, AlertTriangle, Search, Clock } from "lucide-react";

const RANGES = [
  { days: 7, label: "7 din" },
  { days: 30, label: "30 din" },
];

export default function AdminInsights() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async (d = days) => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke("adminStats", { days: d });
      setData(res.data && !res.data.error ? res.data : null);
    } catch (e) {
      setData(null);
    }
    setLoading(false);
  };

  useEffect(() => { load(days); }, [days]);

  const cards = data ? [
    { label: "Searches", value: data.searches_range, hint: `last ${days} din` },
    { label: "No-result", value: `${data.no_result_searches}`, hint: `${data.no_result_percent}% queries fail` },
    { label: "Avg results", value: data.avg_results === null ? "—" : data.avg_results, hint: "per search" },
    { label: "Delivery failures", value: data.delivery_failed, hint: "unlocked but not sent" },
  ] : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold flex items-center gap-2"><TrendingUp className="w-4 h-4 text-sky-400" /> Search Insights</h2>
        <div className="flex items-center gap-2">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              className={`text-xs rounded-full px-3 py-1.5 border transition-colors ${
                days === r.days
                  ? "bg-sky-500/15 border-sky-500/50 text-sky-300"
                  : "border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              {r.label}
            </button>
          ))}
          <button
            onClick={() => load()}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 border border-slate-800 rounded-full px-3 py-1.5 hover:text-white hover:border-slate-600"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-sky-400" /></div>
      ) : !data ? (
        <p className="text-sm text-slate-500">Insights load nahi hui — dobara try karo.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {cards.map((c) => (
              <div key={c.label} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
                <div className="text-xl sm:text-2xl font-bold tracking-tight">
                  {typeof c.value === "number" ? c.value.toLocaleString("en-IN") : c.value}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">{c.label}</div>
                <div className="text-[10px] text-slate-600 mt-0.5">{c.hint}</div>
              </div>
            ))}
          </div>

          {data.slowest_search_ms ? (
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <Clock className="w-3.5 h-3.5" /> Sabse slow search: {data.slowest_search_ms} ms
            </div>
          ) : null}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6">
              <h3 className="text-sm font-semibold mb-4 flex items-center gap-2"><Search className="w-3.5 h-3.5 text-sky-400" /> Top queries</h3>
              {(data.top_searches || []).length === 0 ? (
                <p className="text-sm text-slate-500">Is period me koi successful search nahi.</p>
              ) : (
                <div className="space-y-2">
                  {(data.top_searches || []).map((t, i) => (
                    <div key={i} className="flex items-center justify-between text-sm bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2.5">
                      <span className="truncate text-slate-300">{t.query}</span>
                      <span className="text-sky-400 font-medium shrink-0 ml-3">{t.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6">
              <h3 className="text-sm font-semibold mb-4 flex items-center gap-2"><AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> Failed searches</h3>
              {(data.top_misses || []).length === 0 ? (
                <p className="text-sm text-slate-500">Sab searches me result mila — badhiya.</p>
              ) : (
                <div className="space-y-2">
                  {(data.top_misses || []).map((t, i) => (
                    <div key={i} className="flex items-center justify-between text-sm bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2.5">
                      <span className="truncate text-slate-300">{t.query}</span>
                      <span className="text-amber-400 font-medium shrink-0 ml-3">{t.count}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-slate-600 mt-3">
                Yeh files index me nahi hain — Index Tools me search test karke check karo.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}