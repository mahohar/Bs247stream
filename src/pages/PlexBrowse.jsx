import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { browsePlex, searchPlex } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import SiteFooter from "@/components/SiteFooter";

export default function PlexBrowse({ kind }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const label = kind === "series" ? "Series" : "Movies";

  const load = useCallback(
    async (nextPage, reset) => {
      reset ? setLoading(true) : setLoadingMore(true);
      setError("");
      try {
        const data = query
          ? await searchPlex(query, nextPage, kind)
          : await browsePlex(kind, nextPage);
        const fresh = data.items || [];
        setItems((prev) => {
          if (reset) return fresh;
          const seen = new Set(prev.map((i) => i.id));
          return [...prev, ...fresh.filter((i) => !seen.has(i.id))];
        });
        setHasMore(Boolean(data.hasMore) && fresh.length > 0);
        setPage(nextPage);
      } catch (e) {
        setError(e.message || `Could not load ${label.toLowerCase()}.`);
      }
      setLoading(false);
      setLoadingMore(false);
    },
    [kind, query, label]
  );

  useEffect(() => {
    load(1, true);
  }, [load]);

  const submit = (e) => {
    e.preventDefault();
    setBusy(true);
    setQuery(text.trim());
    setTimeout(() => setBusy(false), 300);
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">{query ? `Results for “${query}”` : `All ${label}`}</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          {query ? `Matching ${label.toLowerCase()} from the live MovieBox catalog.` : `Live ${label.toLowerCase()} feed, refreshed every time you open this page.`}
        </p>

        <PlexSearchInput
          className="mb-5"
          value={text}
          onChange={setText}
          onSubmit={submit}
          busy={busy}
          placeholder={`Search ${label.toLowerCase()}…`}
        />

        <PlexGrid
          items={items}
          loading={loading}
          loadingMore={loadingMore}
          error={error}
          hasMore={hasMore && !query}
          onMore={() => load(page + 1, false)}
          empty={`No ${label.toLowerCase()} found. Try different words.`}
        />

        <p className="mt-8 text-[11px] text-muted-foreground">
          Need 4K releases? <Link to="/plex/4k" className="text-primary hover:underline">Open the 4K Hub</Link>.
        </p>
      </div>
      <SiteFooter />
    </div>
  );
}