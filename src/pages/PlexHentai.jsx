import { useCallback, useEffect, useState } from "react";
import { getHentaiFeed, getHentaiHome, searchHentai } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexAdultGate from "@/components/plex/PlexAdultGate";
import PlexRow from "@/components/plex/PlexRow";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import SiteFooter from "@/components/SiteFooter";

export default function PlexHentai() {
  const [rows, setRows] = useState([]);
  const [feed, setFeed] = useState([]);
  const [page, setPage] = useState(1);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const loadFeed = useCallback(async (nextPage, reset) => {
    reset ? setLoading(true) : setLoadingMore(true);
    try {
      const d = await getHentaiFeed(nextPage);
      const fresh = d.items || [];
      setFeed((prev) => (reset ? fresh : [...prev, ...fresh]));
      setPage(nextPage);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
    setLoadingMore(false);
  }, []);

  useEffect(() => {
    let alive = true;
    getHentaiHome()
      .then((d) => alive && setRows(d.sections || []))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    loadFeed(1, true);
    return () => {
      alive = false;
    };
  }, [loadFeed]);

  const submit = async (e) => {
    e.preventDefault();
    const q = text.trim();
    setQuery(q);
    if (!q) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const d = await searchHentai(q);
      setResults(d.items || []);
    } catch (err) {
      setError(err.message);
    }
    setSearching(false);
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <PlexAdultGate title="HentaiCity">
          <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">HentaiCity</h1>
          <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">Adult animation · 18+ only.</p>

          <PlexSearchInput
            className="mb-5"
            value={text}
            onChange={setText}
            onSubmit={submit}
            busy={searching}
            placeholder="Search videos…"
          />

          {error && (
            <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
              {error}
            </div>
          )}

          {query ? (
            <PlexGrid items={results} loading={searching} empty={`No videos for “${query}”.`} />
          ) : (
            <div className="space-y-8">
              {rows.slice(0, 3).map((row) => (
                <PlexRow key={row.id} title={row.title} items={row.items} />
              ))}

              <section>
                <h2 className="mb-2.5 text-sm font-semibold sm:text-base">Latest videos</h2>
                <PlexGrid
                  items={feed}
                  loading={loading}
                  loadingMore={loadingMore}
                  hasMore={feed.length > 0}
                  onMore={() => loadFeed(page + 1, false)}
                  empty="No videos right now."
                />
              </section>
            </div>
          )}
        </PlexAdultGate>
      </div>
      <SiteFooter />
    </div>
  );
}