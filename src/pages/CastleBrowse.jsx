import { useCallback, useEffect, useState } from "react";
import CastleNav from "@/components/castle/CastleNav";
import CastleGrid from "@/components/castle/CastleGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import PullToRefresh from "@/components/PullToRefresh";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";
import { discoverMedia, searchMedia } from "@/lib/tmdbClient";
import { toCards } from "@/lib/nxClient";

const LABELS = { movie: "Movies", tv: "Series", anime: "Anime" };

const SORTS = [
  { id: "popularity.desc", label: "Trending" },
  { id: "vote_average.desc", label: "Top rated" },
  { id: "primary_release_date.desc", label: "Newest" },
];

const LANGS = [
  { id: "", label: "All" },
  { id: "hi", label: "Hindi" },
  { id: "en", label: "English" },
  { id: "ta", label: "Tamil" },
  { id: "te", label: "Telugu" },
  { id: "ml", label: "Malayalam" },
];

export default function CastleBrowse({ kind = "movie" }) {
  const label = LABELS[kind] || "Movies";
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(SORTS[0].id);
  const [lang, setLang] = useState("");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (nextPage, reset) => {
      if (reset) setLoading(true);
      else setLoadingMore(true);
      setError("");
      try {
        if (query) {
          const data = await searchMedia(query, nextPage);
          const cards = toCards(data.results).filter((c) => (kind === "movie" ? c.type === "movie" : c.type === "tv"));
          setItems((prev) => (reset ? cards : [...prev, ...cards.filter((c) => !prev.some((p) => p.id === c.id && p.type === c.type))]));
          setHasMore(false);
        } else {
          const data = await discoverMedia({
            type: kind === "movie" ? "movie" : "tv",
            page: nextPage,
            sort,
            genre: kind === "anime" ? "Animation" : "",
            language: kind === "anime" ? "ja" : lang,
          });
          const cards = toCards(data.results);
          setItems((prev) => (reset ? cards : [...prev, ...cards.filter((c) => !prev.some((p) => p.id === c.id && p.type === c.type))]));
          setHasMore(cards.length > 0 && nextPage < 10);
        }
        setPage(nextPage);
      } catch (err) {
        setError(err.message || "Could not load this list.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [kind, query, sort, lang]
  );

  useEffect(() => {
    load(1, true);
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setQuery(text.trim());
    setBusy(false);
  };

  return (
    <div className="min-h-screen text-foreground">
      <PullToRefresh onRefresh={() => load(1, true)}>
        <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
          <CastleNav />
          <Seo
            title={`Castle ${label} — Stream and Download`}
            description={`Browse ${label.toLowerCase()} on Castle — open any title to stream and download in every available quality.`}
            path={`/castle/${kind === "movie" ? "movies" : kind === "tv" ? "series" : "anime"}`}
          />

          <div className="space-y-4">
            <h1 className="font-heading text-lg font-bold tracking-tight sm:text-2xl">{label}</h1>

            <PlexSearchInput
              value={text}
              onChange={setText}
              onSubmit={submit}
              busy={busy}
              placeholder={`Search ${label.toLowerCase()}…`}
            />

            {!query && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {SORTS.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSort(s.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        sort === s.id ? "bg-accent/15 text-accent" : "bg-white/[0.04] text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                {kind !== "anime" && (
                  <div className="flex flex-wrap gap-1.5">
                    {LANGS.map((l) => (
                      <button
                        key={l.id || "all"}
                        onClick={() => setLang(l.id)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                          lang === l.id ? "bg-primary/15 text-primary" : "bg-white/[0.04] text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <CastleGrid
              items={items}
              loading={loading}
              error={error}
              empty={`No ${label.toLowerCase()} found.`}
              onLoadMore={hasMore ? () => load(page + 1, false) : null}
              loadingMore={loadingMore}
            />
          </div>
        </div>
      </PullToRefresh>
      <SiteFooter />
    </div>
  );
}