import { Eye, MousePointerClick, Percent, Megaphone } from "lucide-react";
import { ctrOf } from "@/lib/adTrack";

const CARD = "rounded-2xl border border-slate-800 bg-slate-900/70 p-4";

// Saare banners ka total — ads kitna chal raha hai, ek nazar me
export default function AdTotals({ banners = [], loading }) {
  const views = banners.reduce((sum, b) => sum + (Number(b.impressions) || 0), 0);
  const clicks = banners.reduce((sum, b) => sum + (Number(b.clicks) || 0), 0);
  const active = banners.filter((b) => b.enabled !== false).length;

  const items = [
    { label: "Active ads", value: `${active}/${banners.length}`, icon: Megaphone },
    { label: "Impressions", value: views, icon: Eye },
    { label: "Clicks", value: clicks, icon: MousePointerClick },
    { label: "CTR", value: `${ctrOf(views, clicks)}%`, icon: Percent },
  ];

  return (
    <div className={CARD}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((i) => (
          <div key={i.label}>
            <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-slate-500">
              <i.icon className="h-3 w-3" /> {i.label}
            </span>
            {loading ? (
              <div className="mt-2 h-6 w-14 animate-pulse rounded bg-slate-800" />
            ) : (
              <p className="mt-1.5 text-xl font-bold tracking-tight">{i.value}</p>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        Impressions count one view per visitor session. Clicks are counted for image banners only — inside a
        pasted ad code the click happens on the ad network's own page, so only views are tracked there.
      </p>
    </div>
  );
}