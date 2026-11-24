import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getHome, searchMedia } from "@/lib/tmdbClient";
import LastPlayback from '@/components/video/LastPlayback';
import { toCards } from "@/lib/nxClient";
import CastleNav from "@/components/castle/CastleNav";
import CastleHero from "@/components/castle/CastleHero";
import CastleRow from "@/components/castle/CastleRow";
import CastleGrid from "@/components/castle/CastleGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import PullToRefresh from "@/components/PullToRefresh";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function Castle() {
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
  const hero = (home?.trending || []).find((r) => r && r.media_type !== "person") || null;

  return (
    <div className="min-h-screen text-foreground">
      <PullToRefresh onRefresh={loadHome}>
        <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
          <CastleNav />
          <LastPlayback section="castle" />
          <Seo
            title="Castle — Watch Movies, Series and Anime Online"
            description="Castle on Bs247 — browse trending movies, web series and anime, then stream or download in every available quality."
            path="/castle"
          />

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading Castle…
            </div>
          ) : (
            <div className="space-y-7">
              {!query && <CastleHero item={hero} />}

              <PlexSearchInput
                value={text}
                onChange={setText}
                onSubmit={submit}
                busy={searching}
                placeholder="Search movies, series, anime…"
              />

              {query ? (
                <CastleGrid items={results} loading={searching} error={error} empty={`Nothing matched “${query}”.`} />
              ) : (
                <div className="space-y-9">
                  <CastleRow title="Trending now" items={trending} />
                  <CastleRow title="New releases" items={toCards(home?.new_releases)} />
                  <CastleRow title="Popular movies" items={toCards(home?.movies)} />
                  <CastleRow title="Popular series" items={toCards(home?.tv)} />
                  <CastleRow title="Top rated" items={toCards(home?.top_rated)} />
                  <CastleRow title="Coming soon" items={toCards(home?.upcoming)} />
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