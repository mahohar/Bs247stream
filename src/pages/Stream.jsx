import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Loader2, Play, ArrowLeft, Film, Info, Star } from "lucide-react";
import { getHome, searchMedia, img } from "@/lib/tmdbClient";
import MediaRow from "@/components/stream/MediaRow";
import MediaCard from "@/components/stream/MediaCard";

export default function Stream() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const [home, setHome] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState(query);

  useEffect(() => {
    setText(query);
  }, [query]);

  useEffect(() => {
    setLoading(true);
    setError("");
    getHome()
      .then(setHome)
      .catch((e) => setError(e.code === "not_configured" ? "TMDB key set nahi hai — admin se add karwao." : e.message))
      .finally(() => setLoading(false));
  }, []);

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
        setError(e.code === "not_configured" ? "TMDB key set nahi hai — admin se add karwao." : e.message);
      })
      .finally(() => { if (!cancelled) setSearching(false); });
    return () => { cancelled = true; };
  }, [query]);

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    setParams(q ? { q } : {});
  };

  const hero = home?.trending?.[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="fixed inset-0 pointer-events-none">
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
          <Link to="/" className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Bot page
          </Link>
        </nav>

        {/* Search */}
        <form onSubmit={submit} className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Movie ya series ka naam likho…"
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
              "{query}" ke results {results ? `· ${results.length}` : ""}
            </h1>
            {searching ? (
              <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="w-4 h-4 animate-spin" /> Search ho raha hai…</div>
            ) : results && results.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {results.map((item) => (
                  <MediaCard key={`${item.media_type}-${item.id}`} item={item} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Kuch nahi mila. Spelling check karke dobara try karo.</p>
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
                    <Play className="w-4 h-4 fill-white" /> Play karo
                  </Link>
                </div>
              </section>
            )}

            <MediaRow title="Trending This Week" items={home?.trending} />
            <MediaRow title="Popular Movies" items={home?.movies} />
            <MediaRow title="Popular Series" items={home?.tv} />
            <MediaRow title="Top Rated" items={home?.top_rated} />
            <MediaRow title="Upcoming" items={home?.upcoming} />

            <p className="text-[11px] text-slate-600 leading-relaxed">
              Ye page TMDB se sirf movie/series ki jaankari dikhata hai. Playback third-party players se hota hai —
              app koi video file host nahi karta. Kisi server par ads ya error aaye to dusra server try karo.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}