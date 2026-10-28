import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MediaCard from "@/components/stream/MediaCard";

export default function MediaRow({ title, items }) {
  const ref = useRef(null);
  if (!items || items.length === 0) return null;
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * 420, behavior: "smooth" });

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <div className="flex gap-1.5">
          <button onClick={() => scroll(-1)} aria-label="Prev" className="w-8 h-8 rounded-full border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 flex items-center justify-center">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => scroll(1)} aria-label="Next" className="w-8 h-8 rounded-full border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 flex items-center justify-center">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div ref={ref} className="flex gap-3 overflow-x-auto pb-2 snap-x scroll-smooth [scrollbar-width:thin]">
        {items.map((item) => (
          <div key={`${item.media_type}-${item.id}`} className="w-[132px] sm:w-[150px] snap-start">
            <MediaCard item={item} />
          </div>
        ))}
      </div>
    </section>
  );
}