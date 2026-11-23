import { Play } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function CinePosterCard({ item, onSelect }) {
  const meta = [item.type, item.rating ? `★ ${item.rating}` : "", item.upload_time || item.views].filter(Boolean).join(" · ");
  return (
    <button type="button" onClick={() => onSelect(item)} className="group block w-full text-left">
      <span className="relative block aspect-[2/3] w-full overflow-hidden rounded-xl bg-secondary">
        {item.image ? (
          <Image src={item.image} alt={item.title} fittingType="fill" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <span className="grid h-full place-items-center px-2 text-center text-[10px] text-muted-foreground">No poster</span>
        )}
        <span className="absolute inset-0 grid place-items-center bg-background/40 opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-6 w-6 text-primary-foreground" />
        </span>
        {item.quality && (
          <span className="absolute left-1.5 top-1.5 rounded bg-background/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-foreground">
            {item.quality}
          </span>
        )}
      </span>
      <span className="mt-1.5 block truncate text-xs font-semibold text-foreground">{item.title}</span>
      {meta && <span className="block truncate text-[10px] text-muted-foreground">{meta}</span>}
    </button>
  );
}