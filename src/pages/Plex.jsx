import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getHome, searchMedia } from "@/lib/tmdbClient";
import LastPlayback from '@/components/video/LastPlayback';
import { toCards } from "@/lib/nxClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexHero from "@/components/plex/PlexHero";
import PlexRow from "@/components/plex/PlexRow";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import PullToRefresh from "@/components/PullToRefresh";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function Plex() {
  const [home, setHome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const loadHome = useCallback(() => {
    setLoading(true);
    return getHome()
      .then((d) => {
        setHome(d);
        setError("");
      })
      .catch((e) => setError(e.message || "Could not load the catalog."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const submit = async (e) => {
    e.preventDefault();
    const term = text.trim();
    setQuery(term);
    if (!term) {
      setResults([]);
      return;
    }
    setSearching(true);
    setError("");
    try {
      const data = await searchMedia(term, 1);
      setResults(toCards(data.results));
    } catch (err) {
      setError(err.message || "Search failed.");
    } finally {
      setSearching(false);
    }
  };

  const trending = toCards(home?.trending);

  return (
    <div className="min-h-screen text-foreground">
      <PullToRefresh onRefresh={loadHome}>
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />
        <LastPlayback section="plex" />
        <h1 className="sr-only">Bs247 — Watch Movies, Web Series and Anime Online</h1>
        <Seo
          title="Bs247 Movies & Series — Stream and Download"
          description="Browse trending movies, web series and anime on Bs247. Open any title for full details, a built-in HD player and download links."
          path="/plex"
        />

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading catalog…
          </div>
        ) : (
          <div className="space-y-7">
            {!query && <PlexHero hero={trending} />}

            <PlexSearchInput
              value={text}
              onChange={setText}
              onSubmit={submit}
              busy={searching}
              placeholder="Search any movie or series…"
            />

            {query ? (
              <PlexGrid
                items={results}
                loading={searching}
                error={error}
                empty={`Nothing matched “${query}”.`}
              />
            ) : (
              <div className="space-y-8">
                <PlexRow title="Trending this week" items={trending} />
                <PlexRow title="New releases" items={toCards(home?.new_releases)} />
                <PlexRow title="Popular movies" items={toCards(home?.movies)} />
                <PlexRow title="Popular series" items={toCards(home?.tv)} />
                <PlexRow title="Top rated" items={toCards(home?.top_rated)} />
                <PlexRow title="Coming soon" items={toCards(home?.upcoming)} />
                {error && <p className="text-xs text-destructive">{error}</p>}
              </div>
            )}
          </div>
        )}
      </div>
      </PullToRefresh>
      <SiteFooter />
    </div>
  );
}