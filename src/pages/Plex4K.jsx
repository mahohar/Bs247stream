import { useEffect, useState } from "react";
import { getFourKCategory, getFourKHome, searchFourK } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import SiteFooter from "@/components/SiteFooter";

const CATS = [
  { id: "", label: "Latest" },
  { id: "movies", label: "Movies" },
  { id: "series", label: "Series" },
  { id: "anime", label: "Anime" },
  { id: "4k", label: "4K UHD" },
];

export default function Plex4K() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const run = async (nextPage, reset, nextCat = cat, nextQuery = query) => {
    reset ? setLoading(true) : setLoadingMore(true);
    setError("");
    try {
      let data;
      if (nextQuery) data = await searchFourK(nextQuery);
      else if (nextCat) data = await getFourKCategory(nextCat, nextPage);
      else data = await getFourKHome();
      const fresh = data.items || [];
      setItems((prev) => {
        if (reset) return fresh;
        const seen = new Set(prev.map((i) => i.id));
        return [...prev, ...fresh.filter((i) => !seen.has(i.id))];
      });
      setHasMore(Boolean(nextCat) && !nextQuery && fresh.length > 0);
      setPage(nextPage);
    } catch (e) {
      setError(e.message || "Could not load the 4K Hub.");
    }
    setLoading(false);
    setLoadingMore(false);
  };

  useEffect(() => {
    run(1, true, "", "");
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    setQuery(q);
    run(1, true, cat, q);
  };

  const pick = (id) => {
    setCat(id);
    setQuery("");
    setText("");
    run(1, true, id, "");
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">4K Hub</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          High-bitrate releases. Open a title to resolve direct download and stream links.
        </p>

        <PlexSearchInput
          className="mb-3"
          value={text}
          onChange={setText}
          onSubmit={submit}
          placeholder="Search 4K titles…"
        />

        <div className="mb-5 flex flex-wrap gap-1.5">
          {CATS.map((c) => (
            <button
              key={c.id || "latest"}
              onClick={() => pick(c.id)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                cat === c.id && !query
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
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
          empty="Nothing here. Try another category or search."
        />
      </div>
      <SiteFooter />
    </div>
  );
}