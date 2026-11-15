import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import { Image } from "@/components/ui/image";
import { img } from "@/lib/tmdbClient";

// Cinema page ka poster card — click par apna high-quality player khulta hai.
export default function CinemaCard({ item }) {
  const type = item.media_type === "tv" ? "tv" : "movie";
  const poster = item.poster_path ? img(item.poster_path, "w342") : "";
  const year = String(item.release_date || "").slice(0, 4);
  const rating = Number(item.vote_average) || 0;

  return (
    <Link to={`/cinema/watch/${type}/${item.id}`} className="group block w-full">
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-card transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/50">
        <Image
          src={poster}
          alt={item.title || "Poster"}
          loading="lazy"
          className="aspect-[2/3] w-full object-cover opacity-90 transition-all duration-500 group-hover:scale-[1.04] group-hover:opacity-100"
        />
        {rating > 0 && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur">
            <Star className="h-2.5 w-2.5 fill-amber-300" /> {rating.toFixed(1)}
          </span>
        )}
        <span className="absolute right-2 top-2 rounded bg-gradient-to-r from-primary to-accent px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary-foreground">
          {type === "tv" ? "Series" : "Movie"}
        </span>
      </div>
      <p className="mt-2 line-clamp-2 text-xs font-medium leading-snug text-foreground/90 transition-colors group-hover:text-primary sm:text-[13px]">
        {item.title}
      </p>
      <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{year}</p>
    </Link>
  );
}