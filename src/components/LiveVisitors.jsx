import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

// Site par "abhi kitne log live hain" — visitor heartbeat se banta approximate count.
export default function LiveVisitors({ className = "", intervalMs = 30000, compact = false }) {
  const [live, setLive] = useState(null);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke("siteInfo", {})
      .then((res) => {
        if (alive && res?.data?.live_badge_enabled === false) setEnabled(false);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const tick = () =>
      base44.functions
        .invoke("siteAnalytics", { action: "live" })
        .then((res) => {
          if (alive) setLive(Number(res?.data?.live) || 0);
        })
        .catch(() => {});
    tick();
    const id = setInterval(tick, intervalMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [enabled, intervalMs]);

  if (!enabled || live === null) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ${className}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
      </span>
      {compact ? `${live} live` : `${live} ${live === 1 ? "visitor" : "visitors"} live`}
    </span>
  );
}