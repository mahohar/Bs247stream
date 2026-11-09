import { useCallback, useEffect, useState } from "react";
import { discoverMedia, searchMedia } from "@/lib/tmdbClient";
import { toCards } from "@/lib/nxClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import PullToRefresh from "@/components/PullToRefresh";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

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

export default function PlexBrowse({ kind = "movie" }) {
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
      reset ? setLoading(true) : setLoadingMore(true);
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
      } catch (e) {
        setError(e.message || `Could not load ${label.toLowerCase()}.`);
      }
      setLoading(false);
      setLoadingMore(false);
    },
    [kind, query, sort, lang, label]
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
      <PullToRefresh onRefresh={() => load(1, true)}>
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />
        <Seo
          title={`bs247 ${label} — Watch & Download Online`}
          description={`All ${label.toLowerCase()} on bs247 — trending, top rated and newest picks with full details, a built-in player and download links.`}
          path={`/plex/${kind === "movie" ? "movies" : kind === "tv" ? "series" : "anime"}`}
        />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">
          {query
            ? `Results for “${query}”`
            : `${lang ? `${LANGS.find((l) => l.id === lang)?.label || ""} ` : ""}${label}`}
        </h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          Every title plays in the built-in player and has its own download page.
        </p>

        <PlexSearchInput
          className="mb-4"
          value={text}
          onChange={setText}
          onSubmit={submit}
          busy={busy}
          placeholder={`Search ${label.toLowerCase()}…`}
        />

        {!query && (
          <div className="mb-5 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSort(s.id)}
                  className={`select-none rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    sort === s.id ? "bg-primary/15 text-primary" : "bg-white/[0.04] text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {kind !== "anime" && (
              <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:px-0">
                {LANGS.map((l) => (
                  <button
                    key={l.id || "all"}
                    onClick={() => setLang(l.id)}
                    className={`shrink-0 select-none rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                      lang === l.id
                        ? "border-primary/50 bg-primary/10 text-primary"
                        : "border-white/10 text-muted-foreground hover:border-primary/30 hover:text-foreground"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <PlexGrid
          items={items}
          loading={loading}
          loadingMore={loadingMore}
          error={error}
          hasMore={hasMore && !query}
          onMore={() => load(page + 1, false)}
          empty={`No ${label.toLowerCase()} found. Try different words.`}
        />
      </div>
      </PullToRefresh>
      <SiteFooter />
    </div>
  );
}