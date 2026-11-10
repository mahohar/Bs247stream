import { Link } from "react-router-dom";
import { Play, Star } from "lucide-react";
import { Image } from "@/components/ui/image";
import { img } from "@/lib/tmdbClient";
import { castleWatchPath } from "@/lib/castleClient";

export default function CastleHero({ item }) {
  if (!item) return null;
  const backdrop = img(item.backdrop_path || item.poster_path, "w1280");

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/[0.08]">
      <Image src={backdrop} alt={item.title} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/20" />
      <div className="relative flex min-h-[280px] flex-col justify-end gap-3 p-4 sm:min-h-[340px] sm:p-6">
        <span className="w-fit rounded-full bg-accent/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
          Featured on Castle
        </span>
        <h2 className="max-w-lg font-heading text-xl font-bold leading-tight sm:text-3xl">
          {item.title || item.name}
        </h2>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-foreground/70">
          {item.vote_average > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
              <Star className="h-3 w-3 fill-amber-300" /> {Number(item.vote_average).toFixed(1)}
            </span>
          )}
          <span>{String(item.release_date || item.first_air_date || "").slice(0, 4)}</span>
          <span>·</span>
          <span>{item.media_type === "tv" ? "Series" : "Movie"}</span>
        </div>
        <p className="line-clamp-2 max-w-xl text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
          {item.overview}
        </p>
        <Link
          to={castleWatchPath(item.media_type, item.id, 1, 1)}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-accent-foreground sm:text-sm"
        >
          <Play className="h-4 w-4 fill-current" /> Watch now
        </Link>
      </div>
    </section>
  );
}