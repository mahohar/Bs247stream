const CARD = "rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5";

// Range ke andar sabse zyada dekhe gaye pages
export default function TopPagesCard({ pages, loading }) {
  const rows = pages || [];
  const max = rows.reduce((m, r) => Math.max(m, r.visits || 0), 0);

  return (
    <div className={CARD}>
      <h2 className="text-sm font-semibold">Most visited sections</h2>
      <p className="mt-1 text-[11px] text-slate-500">
        Grouped by section — every movie page counts under /plex.
      </p>

      {loading ? (
        <div className="mt-3 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-7 animate-pulse rounded bg-slate-800" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-[11px] text-slate-500">No page data yet for this range.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {rows.map((r) => (
            <li key={r.path}>
              <div className="flex items-baseline justify-between gap-3 text-[11px]">
                <span className="truncate font-mono text-slate-300">{r.path}</span>
                <span className="shrink-0 text-slate-500">{r.visits}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-500/70"
                  style={{ width: `${max ? Math.max(4, Math.round((r.visits / max) * 100)) : 0}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}