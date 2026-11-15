import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Flame, Loader2, PlayCircle, Search, Sparkles } from "lucide-react";
import { getHome, searchMedia, img } from "@/lib/tmdbClient";
import CinemaCard from "@/components/cinema/CinemaCard";
import { Image } from "@/components/ui/image";
import PullToRefresh from "@/components/PullToRefresh";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";
import { listContinueWatching } from "@/lib/watchStore";

function Row({ title, items, icon: Icon }) {
  const ref = useRef(null);
  if (!items?.length) return null;
  const scroll = (dir) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 240), behavior: "smooth" });
  };
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight sm:text-base">
          {Icon && <Icon className="h-4 w-4 text-primary" />} {title}
        </h2>
        <div className="hidden gap-1.5 sm:flex">
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Scroll left"
            className="grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Scroll right"
            className="grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div ref={ref} className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {items.map((item, index) => (
          <div key={`${item.media_type}-${item.id}-${index}`} className="w-[132px] shrink-0 sm:w-[150px]">
            <CinemaCard item={item} />
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Cinema() {
  const [home, setHome] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [resume, setResume] = useState([]);

  const load = useCallback(() => {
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
    load();
    listContinueWatching(10).then(setResume).catch(() => setResume([]));
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    const term = text.trim();
    if (!term) {
      setResults(null);
      return;
    }
    setSearching(true);
    setError("");
    try {
      const data = await searchMedia(term, 1);
      setResults(data.results || []);
    } catch (err) {
      setError(err.message || "Search failed.");
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const cards = (list) => (list || []).filter((r) => r && r.id && (r.poster_path || r.backdrop_path));
  const trending = cards(home?.trending);
  const hero = trending[0];

  return (
    <PullToRefresh onRefresh={load}>
      <div className="min-h-screen text-foreground">
        <Seo
          title="Cinema HD — High Quality Streaming"
          description="Browse movies and series on Bs247 Cinema, choose a playback provider, and select seasons and episodes. HD and subtitle availability depend on the provider."
          path="/cinema"
        />

        <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
          <header className="flex items-center justify-between gap-3 py-4">
            <div>
              <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Cinema HD</span>
              <p className="text-xs text-muted-foreground/80">Movies · series · multiple playback sources</p>
            </div>
            <Link
              to="/plex"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
            >
              Full library <PlayCircle className="h-3.5 w-3.5" />
            </Link>
          </header>

          <form onSubmit={submit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Search a movie or series…"
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary/50 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-60"
            >
              {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Search
            </button>
          </form>

          {loading && !home && (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading cinema…
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </p>
          )}

          {results && !searching && (
            <div className="mt-6">
              {results.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-xs text-muted-foreground">
                  Nothing matched “{text.trim()}”.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  {cards(results).map((item) => (
                    <CinemaCard key={`${item.media_type}-${item.id}`} item={item} />
                  ))}
                </div>
              )}
            </div>
          )}

          {!results && home && (
            <div className="mt-6 space-y-8">
              {hero && (
                <Link
                  to={`/cinema/watch/${hero.media_type === "tv" ? "tv" : "movie"}/${hero.id}`}
                  className="relative block overflow-hidden rounded-3xl border border-white/[0.08]"
                >
                  <Image
                    src={img(hero.backdrop_path || hero.poster_path, "w1280")}
                    alt={hero.title}
                    className="h-[42vw] max-h-[320px] w-full object-cover opacity-70"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                      <Sparkles className="h-3 w-3" /> Featured in HD
                    </p>
                    <h1 className="mt-2 text-xl font-semibold leading-tight tracking-tight sm:text-3xl">
                      {hero.title}
                    </h1>
                    <p className="mt-1 line-clamp-2 max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {hero.overview}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
                      <PlayCircle className="h-3.5 w-3.5" /> Play in HD
                    </span>
                  </div>
                </Link>
              )}

              {resume.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-semibold tracking-tight sm:text-base">Continue watching</h2>
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {resume.map((item) => (
                      <Link
                        key={`${item.media_type}-${item.media_id}`}
                        to={`/cinema/watch/${item.media_type}/${item.media_id}?s=${item.season || 1}&e=${item.episode || 1}`}
                        className="w-[190px] shrink-0 rounded-xl border border-white/[0.08] bg-card p-2.5 transition-colors hover:border-primary/40"
                      >
                        <p className="line-clamp-1 text-xs font-semibold">{item.title}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {item.media_type === "tv"
                            ? `S${item.season || 1} · E${item.episode || 1}`
                            : "Movie"}
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              <Row title="Trending this week" icon={Flame} items={trending} />
              <Row title="New releases" items={cards(home.new_releases)} />
              <Row title="Popular movies" items={cards(home.movies)} />
              <Row title="Popular series" items={cards(home.tv)} />
              <Row title="Top rated" items={cards(home.top_rated)} />
            </div>
          )}
        </div>

        <SiteFooter />
      </div>
    </PullToRefresh>
  );
}