export default function PlexEpisodes({ seasons, season, onSeason, episode, onEpisode }) {
  if (!seasons?.length) return null;
  const current = seasons.find((s) => s.season === season) || seasons[0];
  const total = current?.episodes || 0;

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold sm:text-base">Episodes</h2>

      <div className="flex flex-wrap gap-1.5">
        {seasons.map((s) => (
          <button
            key={s.season}
            onClick={() => onSeason(s.season)}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              s.season === current?.season
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
            }`}
          >
            Season {s.season}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8">
        {Array.from({ length: total }, (_, i) => i + 1).map((ep) => (
          <button
            key={ep}
            onClick={() => onEpisode(ep)}
            className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
              ep === episode
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-white/10 bg-white/[0.02] text-muted-foreground hover:text-foreground"
            }`}
          >
            E{ep}
          </button>
        ))}
      </div>
    </section>
  );
}