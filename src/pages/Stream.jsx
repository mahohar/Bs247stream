import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Loader2, Play, Film, Info, Star, Compass } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getHome, searchMedia, discoverMedia, getGenres, img } from "@/lib/tmdbClient";
import { listContinueWatching, listWatchlist } from "@/lib/watchStore";
import { useAuth } from "@/lib/AuthContext";
import MediaRow from "@/components/stream/MediaRow";
import MediaCard from "@/components/stream/MediaCard";
import ContinueWatching from "@/components/stream/ContinueWatching";
import DiscoveryBar from "@/components/stream/DiscoveryBar";
import ReferralCard from "@/components/referral/ReferralCard";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

const REF_KEY = "telefilter_ref";

export default function Stream() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const { user } = useAuth();

  const [home, setHome] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState(query);

  const [genres, setGenres] = useState([]);
  const [type, setType] = useState("all");
  const [genre, setGenre] = useState("");
  const [sort, setSort] = useState("popularity.desc");
  const [browse, setBrowse] = useState([]);
  const [browseLoading, setBrowseLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [moreLoading, setMoreLoading] = useState(false);

  const [continueItems, setContinueItems] = useState([]);
  const [myList, setMyList] = useState([]);

  useEffect(() => {
    setText(query);
  }, [query]);

  // Referral link → code save karo, URL se hata do
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const code = sp.get("ref");
    if (!code) return;
    localStorage.setItem(REF_KEY, code.trim().toUpperCase());
    sp.delete("ref");
    const next = sp.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${next ? `?${next}` : ""}`);
    setParams(sp, { replace: true });
  }, []);

  // Login ke baad pending referral claim karo
  useEffect(() => {
    if (!user) return;
    const code = localStorage.getItem(REF_KEY);
    if (!code) return;
    base44.functions
      .invoke("referral", { action: "join", code })
      .then(() => localStorage.removeItem(REF_KEY))
      .catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    setLoading(true);
    setError("");
    getHome()
      .then(setHome)
      .catch((e) => setError(e.code === "not_configured" ? "TMDB key is not configured — ask the admin to add it." : e.message))
      .finally(() => setLoading(false));

    getGenres()
      .then((d) => {
        const names = new Set();
        [...(d.movie || []), ...(d.tv || [])].forEach((g) => names.add(g.name));
        setGenres([...names].sort().map((name) => ({ id: name, name })));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setContinueItems([]);
      setMyList([]);
      return;
    }
    listContinueWatching(12).then(setContinueItems).catch(() => {});
    listWatchlist(24).then(setMyList).catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    let cancelled = false;
    setBrowseLoading(true);
    setPage(1);
    discoverMedia({ type, genre, sort, page: 1 })
      .then((d) => {
        if (!cancelled) setBrowse(d.results || []);
      })
      .catch(() => {
        if (!cancelled) setBrowse([]);
      })
      .finally(() => {
        if (!cancelled) setBrowseLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [type, genre, sort]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    let cancelled = false;
    setSearching(true);
    setError("");
    searchMedia(query.trim())
      .then((d) => {
        if (cancelled) return;
        setResults((d.results || []).filter((r) => r.media_type === "movie" || r.media_type === "tv"));
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e.code === "not_configured" ? "TMDB key is not configured — ask the admin to add it." : e.message);
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    setParams(q ? { q } : {});
  };

  const loadMore = async () => {
    const next = page + 1;
    setMoreLoading(true);
    try {
      const d = await discoverMedia({ type, genre, sort, page: next });
      setBrowse((prev) => [...prev, ...(d.results || [])]);
      setPage(next);
    } catch (e) {}
    setMoreLoading(false);
  };

  const hero = home?.trending?.[0];
  const listItems = myList.map((r) => ({
    id: r.media_id,
    media_type: r.media_type,
    title: r.title,
    poster_path: r.poster_path,
    vote_average: r.vote_average || 0,
    release_date: r.release_date || "",
  }));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Seo
        title="bs247 Stream — Movies & Series Online"
        description="Stream movies and web series on bs247. Browse trending titles, search any movie and continue watching where you left off."
        path="/stream"
      />
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[30rem] h-[30rem] bg-sky-500/15 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-[26rem] h-[26rem] bg-indigo-600/15 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pb-16">
        {/* Nav */}
        <nav className="flex items-center justify-between gap-3 py-5">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-sky-500/30">
              <Film className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold tracking-tight">Stream</span>
          </Link>
          <Link
            to="/files"
            className="text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            File index
          </Link>
        </nav>

        {/* Search */}
        <form onSubmit={submit} className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a movie or series name…"
            className="w-full bg-slate-900/80 border border-slate-800 rounded-2xl pl-11 pr-24 py-3.5 text-sm placeholder:text-slate-500 focus:outline-none focus:border-sky-500/60"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-xs font-semibold rounded-xl px-4 py-2"
          >
            Search
          </button>
        </form>

        {error && (
          <div className="flex items-start gap-2 text-sm text-rose-300 border border-rose-500/30 bg-rose-500/10 rounded-xl px-4 py-3 mb-6">
            <Info className="w-4 h-4 mt-0.5 shrink-0" /> {error}
          </div>
        )}

        {/* Search results */}
        {query ? (
          <section className="space-y-4">
            <h1 className="text-lg font-semibold">
              Results for "{query}" {results ? `· ${results.length}` : ""}
            </h1>
            {searching ? (
              <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Searching…</div>
            ) : results && results.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {results.map((item) => (
                  <MediaCard key={`${item.media_type}-${item.id}`} item={item} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No results. Check the spelling and try again.</p>
            )}
          </section>
        ) : loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-500 py-20 justify-center">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading…
          </div>
        ) : (
          <div className="space-y-10">
            {/* Hero */}
            {hero && (
              <section className="relative overflow-hidden rounded-3xl border border-slate-800">
                {hero.backdrop_path && (
                  <img src={img(hero.backdrop_path, "w780")} alt={hero.title} className="absolute inset-0 w-full h-full object-cover" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-slate-950/20" />
                <div className="relative p-6 sm:p-10 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300 bg-sky-500/15 border border-sky-500/30 rounded-full px-2.5 py-1 mb-3">
                    <Star className="w-2.5 h-2.5 fill-sky-300" /> Trending now
                  </span>
                  <h1 className="text-xl sm:text-4xl font-bold tracking-tight leading-tight">{hero.title || hero.name}</h1>
                  <p className="mt-2 text-sm text-slate-400 line-clamp-3">{hero.overview}</p>
                  <Link
                    to={`/stream/${hero.media_type === "tv" ? "tv" : "movie"}/${hero.id}`}
                    className="mt-5 inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white text-sm font-semibold rounded-xl px-5 py-2.5"
                  >
                    <Play className="w-4 h-4 fill-white" /> Play now
                  </Link>
                </div>
              </section>
            )}

            <ContinueWatching items={continueItems} />
            {listItems.length > 0 && <MediaRow title="My List" items={listItems} />}

            <ReferralCard />

            {/* Browse */}
            <section className="space-y-5">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-400" />
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight">Browse</h2>
              </div>

              <DiscoveryBar
                type={type}
                onType={setType}
                genre={genre}
                onGenre={setGenre}
                sort={sort}
                onSort={setSort}
                genres={genres}
              />

              {browseLoading ? (
                <div className="flex items-center gap-2 text-sm text-slate-500 py-10 justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading titles…
                </div>
              ) : browse.length === 0 ? (
                <p className="text-sm text-slate-500">Nothing found for this filter. Try another genre.</p>
              ) : (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                    {browse.map((item) => (
                      <MediaCard key={`${item.media_type}-${item.id}`} item={item} />
                    ))}
                  </div>
                  <div className="flex justify-center">
                    <button
                      onClick={loadMore}
                      disabled={moreLoading}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-5 py-2.5 text-xs font-semibold text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-50 transition-colors"
                    >
                      {moreLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Load more
                    </button>
                  </div>
                </>
              )}
            </section>

            <MediaRow title="Trending This Week" items={home?.trending} />
            <MediaRow title="Popular Movies" items={home?.movies} />
            <MediaRow title="Popular Series" items={home?.tv} />
            <MediaRow title="Top Rated" items={home?.top_rated} />
            <MediaRow title="Upcoming" items={home?.upcoming} />

            <p className="text-[11px] text-slate-600 leading-relaxed">
              This page only shows movie and series information from TMDB. Playback happens on third-party
              players — this app does not host any video file. If a server shows ads or errors, try another server.
            </p>
          </div>
        )}
      </div>

      <SiteFooter variant="dark" />
    </div>
  );
}