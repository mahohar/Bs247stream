import { Film, Tv, Sparkles } from "lucide-react";

const TYPES = [
  { id: "all", label: "All", icon: Sparkles },
  { id: "movie", label: "Movies", icon: Film },
  { id: "tv", label: "Series", icon: Tv },
];

export const SORTS = [
  { id: "popularity.desc", label: "Most popular" },
  { id: "vote_average.desc", label: "Top rated" },
  { id: "primary_release_date.desc", label: "Newest" },
];

export default function DiscoveryBar({ type, onType, genre, onGenre, sort, onSort, genres }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border border-slate-800 bg-slate-900/60 p-1">
          {TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => onType(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] sm:text-xs font-semibold transition-colors ${
                type === t.id ? "bg-sky-500 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          ))}
        </div>

        <select
          value={genre}
          onChange={(e) => onGenre(e.target.value)}
          className="rounded-full border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500/60"
        >
          <option value="">All genres</option>
          {(genres || []).map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => onSort(e.target.value)}
          className="rounded-full border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500/60"
        >
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
    </section>
  );
}