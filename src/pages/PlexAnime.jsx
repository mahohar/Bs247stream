import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Flame, Sparkles, Star } from "lucide-react";
import { getAnimeCatalog, getAnimeHome, searchAnime } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexRow from "@/components/plex/PlexRow";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import SiteFooter from "@/components/SiteFooter";

export default function PlexAnime() {
  const [data, setData] = useState({ hero: [], rows: [], trending: [], popular: [] });
  const [catalog, setCatalog] = useState({ movies: [], series: [] });
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getAnimeHome()
      .then((d) => alive && setData({ hero: d.hero || [], rows: d.rows || [], trending: d.trending || [], popular: d.popular || [] }))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    getAnimeCatalog()
      .then((d) => alive && setCatalog({ movies: d.movies || [], series: d.series || [] }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const hero = useMemo(() => data.hero.slice(0, 4), [data.hero]);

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
      const d = await searchAnime(q);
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

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">Anime</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          Subbed and multi-audio anime — movies, series and the latest episodes.
        </p>

        <PlexSearchInput
          className="mb-5"
          value={text}
          onChange={setText}
          onSubmit={submit}
          busy={searching}
          placeholder="Search anime…"
        />

        {error && (
          <div className="mb-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
            {error}
          </div>
        )}

        {query ? (
          <PlexGrid items={results} loading={searching} empty={`No anime found for “${query}”.`} />
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading anime…
          </div>
        ) : (
          <div className="space-y-8">
            {hero.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {hero.map((item) => (
                  <Link
                    key={item.id}
                    to={`/plex/anime/${item.id}`}
                    className="group relative overflow-hidden rounded-2xl border border-white/10"
                  >
                    <img
                      src={item.backdrop || item.cover}
                      alt={item.title}
                      loading="lazy"
                      className="h-40 w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105 sm:h-44"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                        <Sparkles className="h-2.5 w-2.5" /> {item.type === "movie" ? "Movie" : "Series"}
                      </span>
                      <p className="mt-1.5 line-clamp-2 text-sm font-semibold">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {[item.year, item.rating ? `★ ${item.rating.toFixed(1)}` : "", item.genre].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {data.trending.length > 0 && (
              <section>
                <h2 className="mb-2.5 inline-flex items-center gap-1.5 text-sm font-semibold sm:text-base">
                  <Flame className="h-4 w-4 text-primary" /> Trending now
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {data.trending.map((name) => (
                    <button
                      key={name}
                      onClick={async () => {
                        setText(name);
                        setQuery(name);
                        setSearching(true);
                        const d = await searchAnime(name).catch(() => ({ items: [] }));
                        setResults(d.items || []);
                        setSearching(false);
                      }}
                      className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Star className="mr-1 inline h-2.5 w-2.5" /> {name}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {data.rows.map((row) => (
              <PlexRow key={row.id} title={row.title} items={row.items} />
            ))}

            {catalog.series.length > 0 && <PlexRow title="Anime series · full catalog" items={catalog.series} />}
            {catalog.movies.length > 0 && <PlexRow title="Anime movies · full catalog" items={catalog.movies} />}
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}