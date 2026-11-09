import { Languages } from "lucide-react";

// Player ke andar ke audio tracks — Hindi / English / Tamil ...
export default function AudioLanguageBar({ tracks, active, onChange }) {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        <Languages className="h-3.5 w-3.5 text-sky-400" /> Audio
      </span>
      <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
        {tracks.map((t) => {
          const on = t.index === active;
          return (
            <button
              key={t.index}
              type="button"
              onClick={() => onChange(t.index)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                on
                  ? "border-sky-500/70 bg-sky-500/15 text-sky-300"
                  : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600"
              }`}
            >
              {t.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}