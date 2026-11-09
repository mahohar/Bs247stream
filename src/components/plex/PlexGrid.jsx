import { Loader2 } from "lucide-react";
import PlexCard from "@/components/plex/PlexCard";

export default function PlexGrid({ items = [], loading, loadingMore, error, onMore, hasMore, empty }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-3 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="aspect-[2/3] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-5 text-center text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 py-14 text-center text-sm text-muted-foreground">
        {empty || "Nothing here right now — try another search."}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-3 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
        {items.map((item, index) => (
          <PlexCard key={`${item.provider}-${item.id}-${index}`} item={item} />
        ))}
      </div>
      {hasMore && (
        <div className="flex justify-center">
          <button
            onClick={onMore}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-60"
          >
            {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Load more
          </button>
        </div>
      )}
    </div>
  );
}