import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getSeason } from "@/lib/tmdbClient";

export default function NxSeasonPicker({ detailId, seasons = [], season, episode, onSelect }) {
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!detailId || !season) return;
    let alive = true;
    setLoading(true);
    getSeason(detailId, season)
      .then((d) => alive && setEpisodes(d.episodes || []))
      .catch(() => alive && setEpisodes([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [detailId, season]);

  if (!seasons.length) return null;

  return (
    <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Season</span>
        {seasons.map((s) => (
          <button
            key={s.season_number}
            onClick={() => onSelect(s.season_number, 1)}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
              Number(season) === s.season_number
                ? "bg-primary/15 text-primary"
                : "bg-white/[0.04] text-muted-foreground hover:text-foreground"
            }`}
          >
            {s.season_number}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {!loading && episodes.some(e => e.episode_number === episode + 1) && <button type="button" className="rounded-lg bg-secondary px-3 py-2 text-xs text-primary" onClick={() => onSelect(season,episode+1)}>Next episode</button>}
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Episode</span>
        {loading ? (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" /> Loading…
          </span>
        ) : episodes.length === 0 ? (
          <span className="text-[11px] text-muted-foreground">No episodes listed.</span>
        ) : (
          episodes.map((e) => (
            <button
              key={e.episode_number}
              onClick={() => onSelect(season, e.episode_number)}
              title={e.name}
              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                Number(episode) === e.episode_number
                  ? "bg-primary/15 text-primary"
                  : "bg-white/[0.04] text-muted-foreground hover:text-foreground"
              }`}
            >
              E{e.episode_number}
            </button>
          ))
        )}
      </div>
    </div>
  );
}