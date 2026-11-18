import { Play, Star } from "lucide-react";
import { Image } from "@/components/ui/image";
import { img } from "@/lib/tmdbClient";

export default function CineResultCard({ item, onSelect }) {
  const type = item.media_type === "tv" ? "tv" : "movie";
  const year = String(item.release_date || "").slice(0, 4);

  return (
    <button type="button" onClick={() => onSelect(type, item.id)} className="group block w-full text-left">
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/[0.08] bg-card">
        <Image
          src={img(item.poster_path || item.backdrop_path, "w342")}
          alt={item.title}
          fittingType="fill"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-gradient-to-t from-black/85 to-transparent pb-2 pt-8 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-3 w-3" /> Play
        </span>
        {Number(item.vote_average) > 0 && (
          <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
            <Star className="h-2.5 w-2.5 fill-amber-300" /> {Number(item.vote_average).toFixed(1)}
          </span>
        )}
      </div>
      <p className="mt-1.5 line-clamp-2 text-[11px] font-semibold leading-tight sm:text-xs">{item.title}</p>
      <p className="text-[10px] text-muted-foreground">
        {year ? `${year} · ` : ""}
        {type === "tv" ? "Series" : "Movie"}
      </p>
    </button>
  );
}