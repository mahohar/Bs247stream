import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PlexCard from "@/components/plex/PlexCard";

export default function PlexRow({ title, items }) {
  const ref = useRef(null);

  const scroll = (dir) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 240), behavior: "smooth" });
  };

  if (!items?.length) return null;

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold tracking-tight sm:text-base">{title}</h2>
        <div className="hidden gap-1.5 sm:flex">
          <button onClick={() => scroll(-1)} aria-label="Scroll left" className="grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Scroll right" className="grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div ref={ref} className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {items.map((item, index) => (
          <div key={`${item.provider || "mb"}-${item.id}-${index}`} className="w-[132px] shrink-0 sm:w-[150px]">
            <PlexCard item={item} />
          </div>
        ))}
      </div>
    </section>
  );
}