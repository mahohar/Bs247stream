import { Link } from "react-router-dom";
import { Play, Tv } from "lucide-react";
import { img } from "@/lib/tmdbClient";

export default function ContinueWatching({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight">Continue watching</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">Pick up exactly where you left off.</p>
        </div>
      </div>

      <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((rec) => {
          const isTv = rec.media_type === "tv";
          const to = `/stream/${isTv ? "tv" : "movie"}/${rec.media_id}${
            isTv ? `?s=${rec.season || 1}&e=${rec.episode || 1}` : ""
          }`;
          return (
            <Link
              key={rec.id}
              to={to}
              className="group snap-start shrink-0 w-[220px] sm:w-[248px] rounded-2xl overflow-hidden border border-slate-800 bg-slate-900/60 hover:border-sky-500/60 transition-colors"
            >
              <div className="relative aspect-video bg-slate-900">
                {rec.poster_path && (
                  <img
                    src={img(rec.poster_path, "w500")}
                    alt={rec.title}
                    loading="lazy"
                    className="w-full h-full object-cover opacity-70 group-hover:opacity-90 transition-opacity"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-10 h-10 rounded-full bg-sky-500/90 text-white flex items-center justify-center shadow-lg shadow-sky-500/30 group-hover:scale-105 transition-transform">
                    <Play className="w-4 h-4 fill-white ml-0.5" />
                  </span>
                </span>
                {isTv && (
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                    <Tv className="w-2.5 h-2.5" /> S{rec.season || 1} · E{rec.episode || 1}
                  </span>
                )}
              </div>
              <div className="px-3 py-2.5">
                <p className="text-xs sm:text-sm font-medium text-slate-200 line-clamp-1">{rec.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
                  {isTv ? rec.episode_name || "Resume episode" : "Resume movie"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}