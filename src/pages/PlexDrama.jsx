import { useEffect, useState } from "react";
import { browseDrama } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import SiteFooter from "@/components/SiteFooter";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "series", label: "Series" },
  { id: "movies", label: "Movies" },
];

export default function PlexDrama() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const run = async (nextPage, reset, nextFilter = filter, nextQuery = query) => {
    reset ? setLoading(true) : setLoadingMore(true);
    setError("");
    try {
      const data = await browseDrama(nextQuery, nextFilter, nextPage);
      const fresh = data.items || [];
      setItems((prev) => {
        if (reset) return fresh;
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...fresh.filter((i) => !seen.has(i.id))];
      });
      setHasMore(Boolean(data.hasMore) && fresh.length > 0);
      setPage(nextPage);
    } catch (e) {
      setError(e.message || "Could not load dramas.");
    }
    setLoading(false);
    setLoadingMore(false);
  };

  useEffect(() => {
    run(1, true, "all", "");
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    setQuery(q);
    run(1, true, filter, q);
  };

  const pick = (id) => {
    setFilter(id);
    run(1, true, id, query);
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">Drama</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          K-drama, C-drama, Turkish and world titles — pick one to see its details and where it streams.
        </p>

        <PlexSearchInput
          className="mb-3"
          value={text}
          onChange={setText}
          onSubmit={submit}
          placeholder="Search dramas…"
        />

        <div className="mb-5 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => pick(f.id)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                filter === f.id
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <PlexGrid
          items={items}
          loading={loading}
          loadingMore={loadingMore}
          error={error}
          hasMore={hasMore}
          onMore={() => run(page + 1, false)}
          empty="No dramas found. Try another title."
        />
      </div>
      <SiteFooter />
    </div>
  );
}