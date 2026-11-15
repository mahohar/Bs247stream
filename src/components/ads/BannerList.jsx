import { Trash2, Image as ImageIcon, Code2, Eye, MousePointerClick } from "lucide-react";
import { Image } from "@/components/ui/image";
import { placementLabel } from "@/lib/adPlacements";
import { formatLabel } from "@/lib/adPresets";
import { ctrOf } from "@/lib/adTrack";

export default function BannerList({ banners, onToggle, onEdit, onDelete, loading }) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-[74px] animate-pulse rounded-xl border border-slate-800 bg-slate-900/50" />
        ))}
      </div>
    );
  }

  if (banners.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-800 py-10 text-center text-xs text-slate-500">
        No banners yet — add your first one above.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {banners.map((b) => {
        const isCode = b.mode === "code";
        return (
          <div key={b.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-2.5 sm:gap-3">
            <div className="grid h-12 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-background sm:h-14 sm:w-24">
              {isCode ? (
                <Code2 className="h-4 w-4 text-sky-400" />
              ) : b.image_url ? (
                <Image src={b.image_url} alt={b.name} className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-4 w-4 text-slate-700" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{b.name}</p>
              <p className="truncate text-[11px] text-slate-500">
                {placementLabel(b.placement)} · {isCode ? formatLabel(b.code) : "Image"}
                {!isCode && b.target_url ? " · link set" : ""}
              </p>
              <p className="mt-0.5 flex items-center gap-2.5 text-[10px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3 w-3" /> {Number(b.impressions) || 0}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MousePointerClick className="h-3 w-3" /> {Number(b.clicks) || 0}
                </span>
                <span className="text-slate-400">{ctrOf(b.impressions, b.clicks)}% CTR</span>
              </p>
            </div>
            <div className="flex w-full shrink-0 items-center justify-end gap-2 sm:w-auto">
            <button
              onClick={() => onToggle(b)}
              className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                b.enabled !== false
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-700 text-slate-500"
              }`}
            >
              {b.enabled !== false ? "On" : "Off"}
            </button>
            <button onClick={() => onEdit(b)} className="shrink-0 px-1 text-xs text-slate-400 hover:text-slate-200">
              Edit
            </button>
            <button
              onClick={() => onDelete(b.id)}
              className="shrink-0 p-2 text-muted-foreground transition-colors hover:text-destructive"
              aria-label={`Delete ${b.name}`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}