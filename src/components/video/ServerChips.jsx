import { Layers } from "lucide-react";

// Player ke saare video sources ki chip row — koi bhi source fail ho to
// ek tap me agla provider try hota hai.
export default function ServerChips({ sources, active, onPick, loading }) {
  if (!sources || sources.length < 2) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          <Layers className="h-3 w-3" /> {sources.length} video sources
        </p>
        <p className="text-[10px] text-muted-foreground/70">
          {loading ? "Connecting…" : `Playing: ${sources[active]?.n || ""}`}
        </p>
      </div>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sources.map((source, index) => {
          const isActive = index === active;
          return (
            <button
              key={`${source.n}-${index}`}
              type="button"
              onClick={() => onPick(index)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-white/[0.05] text-muted-foreground hover:bg-white/[0.1] hover:text-foreground"
              }`}
            >
              {source.n}
            </button>
          );
        })}
      </div>
    </div>
  );
}