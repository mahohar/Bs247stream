import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import CastleCard from "./CastleCard";

export default function CastleRow({ title, items = [] }) {
  const ref = useRef(null);
  if (!items.length) return null;

  const scroll = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h2>
        <div className="flex shrink-0 items-center gap-1">
          <button onClick={() => scroll(-1)} aria-label="Scroll back" className="rounded-lg bg-white/[0.05] p-1.5 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Scroll forward" className="rounded-lg bg-white/[0.05] p-1.5 text-muted-foreground hover:text-foreground">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <div key={`${item.type}-${item.id}`} className="w-[112px] shrink-0 snap-start sm:w-[140px]">
            <CastleCard item={item} />
          </div>
        ))}
      </div>
    </section>
  );
}