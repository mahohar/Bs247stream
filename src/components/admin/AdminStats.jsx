import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Send, RefreshCw } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";

export default function AdminStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke("adminStats", {});
      setStats(res.data);
    } catch (e) {
      setStats(null);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const cards = stats ? [
    { label: "Indexed Files", value: stats.total_files },
    { label: "Total Users", value: stats.total_users },
    { label: "Total Searches", value: stats.total_searches },
    { label: "Searches Today", value: stats.searches_today },
    { label: "Unlocks", value: stats.total_unlocks },
    { label: "Files Delivered", value: stats.delivered_files },
    { label: "Active Users Today", value: stats.active_users_today },
    { label: "Searches (7 days)", value: stats.searches_week },
  ] : [];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Live Stats</h2>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 text-xs text-slate-400 border border-slate-800 rounded-full px-4 py-2 hover:text-white hover:border-slate-600"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {loading && !stats ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-sky-400" /></div>
      ) : !stats ? (
        <p className="text-sm text-slate-500">Stats load nahi hui — dobara try karo.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {cards.map((c) => (
              <div key={c.label} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
                <div className="text-xl sm:text-2xl font-bold tracking-tight">{Number(c.value || 0).toLocaleString("en-IN")}</div>
                <div className="text-[11px] text-slate-500 mt-1">{c.label}</div>
              </div>
            ))}
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6">
            <h3 className="text-sm font-semibold mb-4">Searches — last 7 days</h3>
            {!(stats.chart || []).some((d) => d.searches > 0) ? (
              <p className="text-sm text-slate-500 text-center py-8">Abhi koi search nahi hui — bot chalu hone ke baad yahan chart dikhega.</p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.chart || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 12 }}
                      labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                      cursor={{ fill: "rgba(56,189,248,0.06)" }}
                    />
                    <Bar dataKey="searches" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6">
            <h3 className="text-sm font-semibold mb-4">Top Searched Queries</h3>
            {(stats.top_searches || []).length === 0 ? (
              <p className="text-sm text-slate-500">Abhi koi search nahi hui.</p>
            ) : (
              <div className="space-y-2">
                {stats.top_searches.map((t, i) => (
                  <div key={i} className="flex items-center justify-between text-sm bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2.5">
                    <span className="truncate text-slate-300">{t.query}</span>
                    <span className="text-sky-400 font-medium shrink-0 ml-3">{t.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}