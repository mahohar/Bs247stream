import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { img } from "@/lib/tmdbClient";

export default function MediaCard({ item }) {
  const title = item.title || item.name || "Untitled";
  const year = (item.release_date || item.first_air_date || "").slice(0, 4);
  return (
    <Link
      to={`/stream/${item.media_type === "tv" ? "tv" : "movie"}/${item.id}`}
      className="group block"
    >
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-card transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/50 group-hover:shadow-neon">
        {item.poster_path ? (
          <img
            src={img(item.poster_path, "w500")}
            alt={title}
            loading="lazy"
            className="aspect-[2/3] w-full object-cover opacity-90 transition-all duration-500 group-hover:scale-[1.04] group-hover:opacity-100"
          />
        ) : (
          <div className="flex aspect-[2/3] w-full items-center justify-center px-2 text-center text-xs text-muted-foreground">
            {title}
          </div>
        )}
        {item.vote_average > 0 && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur sm:text-[11px]">
            <Star className="h-2.5 w-2.5 fill-amber-300" /> {item.vote_average.toFixed(1)}
          </span>
        )}
        <span className="absolute right-2 top-2 rounded bg-gradient-to-r from-primary to-accent px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary-foreground">
          {item.media_type === "tv" ? "Series" : "Movie"}
        </span>
      </div>
      <p className="mt-2.5 line-clamp-2 text-xs font-medium leading-snug text-foreground/90 transition-colors group-hover:text-primary sm:text-sm">
        {title}
      </p>
      {year && <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">{year}</p>}
    </Link>
  );
}