import { useEffect, useState } from "react";
import { Activity, Loader2, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";

const CARD = "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5";

// Admin ke liye live visitors — har 20s par refresh, last refresh time ke saath.
export default function LiveNowCard() {
  const [live, setLive] = useState(null);
  const [at, setAt] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      base44.functions
        .invoke("siteAnalytics", { action: "live" })
        .then((res) => {
          if (!alive) return;
          setLive(Number(res?.data?.live) || 0);
          setAt(new Date());
          setFailed(false);
        })
        .catch(() => {
          if (alive) setFailed(true);
        });
    load();
    const id = setInterval(load, 20000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-emerald-300">
          <Activity className="h-3 w-3" /> Live now
        </span>
        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500">
          {failed ? (
            "Refresh failed"
          ) : at ? (
            <>
              <RefreshCw className="h-3 w-3" /> Updated {at.toLocaleTimeString("en-IN", { hour12: false })}
            </>
          ) : (
            <Loader2 className="h-3 w-3 animate-spin" />
          )}
        </span>
      </div>

      <div className="mt-3 flex items-end gap-2">
        <p className="text-3xl font-bold tracking-tight text-emerald-300">{live === null ? "—" : live}</p>
        <p className="pb-1 text-[11px] text-slate-500">
          {live === 1 ? "visitor active in the last 3 minutes" : "visitors active in the last 3 minutes"}
        </p>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        Approximate, from the browser heartbeat of your own site tracking. Refreshes automatically every 20 seconds.
      </p>
    </div>
  );
}