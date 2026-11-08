import { Link } from "react-router-dom";
import { Star, Play } from "lucide-react";
import { Image } from "@/components/ui/image";

export default function AnimeCard({ item }) {
  return (
    <Link to={`/plex/anime/${encodeURIComponent(item.id)}`} className="group w-[128px] shrink-0 sm:w-[148px]">
      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
        <Image
          src={item.cover}
          alt={item.title}
          className="aspect-[2/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
        {item.rating > 0 && (
          <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
            <Star className="h-2.5 w-2.5 fill-amber-300" /> {item.rating.toFixed(1)}
          </span>
        )}
        {item.episodes > 0 && item.type === "series" && (
          <span className="absolute right-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white/85">
            EP {item.episodes}
          </span>
        )}
        <span className="absolute inset-0 grid place-items-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-snug text-foreground/90 sm:text-xs">{item.title}</p>
      <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
        {[item.year, item.meta].filter(Boolean).join(" · ")}
      </p>
    </Link>
  );
}