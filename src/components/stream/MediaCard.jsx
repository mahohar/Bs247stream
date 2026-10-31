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
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 border border-slate-800 group-hover:border-sky-500/60 group-hover:shadow-lg group-hover:shadow-sky-500/10 transition-all duration-300">
        {item.poster_path ? (
          <img
            src={img(item.poster_path, "w500")}
            alt={title}
            loading="lazy"
            className="w-full aspect-[2/3] object-cover group-hover:scale-[1.04] transition-transform duration-500"
          />
        ) : (
          <div className="w-full aspect-[2/3] flex items-center justify-center text-xs text-slate-600 px-2 text-center">
            {title}
          </div>
        )}
        {item.vote_average > 0 && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-slate-950/85 backdrop-blur rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-amber-300">
            <Star className="w-2.5 h-2.5 fill-amber-300" /> {item.vote_average.toFixed(1)}
          </span>
        )}
        <span className="absolute top-2 right-2 text-[9px] font-bold uppercase tracking-wide bg-sky-500/90 text-white rounded px-1.5 py-0.5">
          {item.media_type === "tv" ? "Series" : "Movie"}
        </span>
      </div>
      <p className="mt-2.5 text-xs sm:text-sm font-medium text-slate-200 line-clamp-2 leading-snug group-hover:text-sky-300 transition-colors">
        {title}
      </p>
      {year && <p className="mt-0.5 text-[11px] sm:text-xs text-slate-500">{year}</p>}
    </Link>
  );
}