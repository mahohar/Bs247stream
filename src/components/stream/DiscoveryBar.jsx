import { Film, Tv, Sparkles } from "lucide-react";
import PickerDrawer from "@/components/ui/PickerDrawer";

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

const TRIGGER =
  "rounded-full border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-xs text-slate-200 transition-colors hover:border-sky-500/50";

export default function DiscoveryBar({ type, onType, genre, onGenre, sort, onSort, genres }) {
  const genreOptions = [
    { value: "", label: "All genres" },
    ...(genres || []).map((g) => ({ value: String(g.id), label: g.name })),
  ];
  const sortOptions = SORTS.map((s) => ({ value: s.id, label: s.label }));

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border border-slate-800 bg-slate-900/60 p-1">
          {TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => onType(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors sm:text-xs ${
                type === t.id ? "bg-sky-500 text-white" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>

        <PickerDrawer
          title="Filter by genre"
          value={genre}
          options={genreOptions}
          onChange={onGenre}
          className={TRIGGER}
        />

        <PickerDrawer
          title="Sort results"
          value={sort}
          options={sortOptions}
          onChange={onSort}
          className={TRIGGER}
        />
      </div>
    </section>
  );
}