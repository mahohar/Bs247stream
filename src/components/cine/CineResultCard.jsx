import { Play } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function CineResultCard({ item, onSelect }) {
  return (
    <button type="button" onClick={() => onSelect(item.path)} className="block w-full text-left">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-border bg-card">
        <Image src={item.poster_url} alt={item.title} fittingType="fill" className="h-full w-full object-cover" />
        <span className="absolute bottom-2 right-2 rounded-full bg-primary p-1.5 text-primary-foreground"><Play className="h-3 w-3" /></span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-tight sm:text-xs">{item.title}</p>
      <p className="mt-0.5 text-[10px] capitalize text-muted-foreground">{item.year ? `${item.year} · ` : ""}{item.kind}</p>
    </button>
  );
}