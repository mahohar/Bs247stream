import { Loader2 } from "lucide-react";

export default function EpisodePicker({ seasons, season, onSeason, episodes, episode, onEpisode, loading }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Episodes</h2>
        <select
          value={season}
          onChange={(e) => onSeason(Number(e.target.value))}
          className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-sky-500/60"
        >
          {(seasons || []).map((s) => (
            <option key={s.season_number} value={s.season_number}>
              Season {s.season_number}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Episodes load ho rahe hain…</div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(episodes || []).map((ep) => {
            const on = ep.episode_number === episode;
            return (
              <button
                key={ep.episode_number}
                onClick={() => onEpisode(ep.episode_number)}
                title={ep.name}
                className={`h-10 min-w-[42px] px-3 rounded-lg text-sm font-semibold border transition-colors ${
                  on
                    ? "bg-sky-500 text-white border-sky-500"
                    : "border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                {ep.episode_number}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}