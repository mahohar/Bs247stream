import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Loader2, Play, Clapperboard, Info, Star, FolderOpen, ArrowLeft } from "lucide-react";
import { getPlexShelves, searchPlex } from "@/lib/plexClient";
import PlexRow from "@/components/plex/PlexRow";
import PlexCard from "@/components/plex/PlexCard";
import { Image } from "@/components/ui/image";
import SiteFooter from "@/components/SiteFooter";

const TABS = [
  { id: "all", label: "All" },
  { id: "movie", label: "Movies" },
  { id: "series", label: "Series" },
];

export default function Plex() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const tab = params.get("tab") || "all";

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState(query);

  useEffect(() => setText(query), [query]);

  useEffect(() => {
    setLoading(true);
    setError("");
    getPlexShelves()
      .then((d) => setRows(d.rows || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    let cancelled = false;
    setSearching(true);
    searchPlex(query.trim(), 1, tab)
      .then((d) => {
        if (!cancelled) setResults(d.items || []);
      })
      .catch((e) => {
        if (!cancelled) {
          setResults([]);
          setError(e.message);
        }
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, tab]);

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    setParams(q ? { q, tab } : {});
  };

  const pickTab = (id) => {
    if (query) setParams({ q: query, tab: id });
    else setParams({ tab: id });
  };

  const hero = rows[0]?.items?.[0];

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pb-14">
        <header className="flex flex-wrap items-center justify-between gap-3 py-4">
          <Link to="/plex" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground neon-glow">
              <Clapperboard className="h-4 w-4" />
            </span>
            <span className="font-heading text-[15px] font-semibold tracking-tight">Plex</span>
          </Link>
          <nav className="flex items-center gap-1 text-xs">
            <Link to="/" className="rounded-full px-3 py-2 text-muted-foreground hover:bg-white/[0.06] hover:text-foreground">Home</Link>
            <Link to="/files" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-muted-foreground hover:bg-white/[0.06] hover:text-foreground">
              <FolderOpen className="h-3.5 w-3.5" /> Files
            </Link>
            <Link to="/stream" className="rounded-full px-3 py-2 text-muted-foreground hover:bg-white/[0.06] hover:text-foreground">TMDB</Link>
          </nav>
        </header>

        <form onSubmit={submit} className="relative mb-4">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search a movie or series…"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] py-3.5 pl-11 pr-24 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            Search
          </button>
        </form>

        <div className="mb-6 flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => pickTab(t.id)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                tab === t.id
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}

        {query ? (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-sm font-semibold sm:text-base">
                Results for "{query}" {results ? `· ${results.length}` : ""}
              </h1>
              <Link to="/plex" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary">
                <ArrowLeft className="h-3 w-3" /> Back
              </Link>
            </div>
            {searching ? (
              <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Searching…
              </div>
            ) : results?.length ? (
              <div className="flex flex-wrap gap-3">
                {results.map((item) => (
                  <PlexCard key={`${item.type}-${item.id}`} item={item} />
                ))}
              </div>
            ) : (
              <p className="py-10 text-sm text-muted-foreground">No results. Check the spelling and try again.</p>
            )}
          </section>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading catalog…
          </div>
        ) : (
          <div className="space-y-8">
            {hero && (
              <section className="relative overflow-hidden rounded-3xl border border-white/10">
                <Image src={hero.cover} alt={hero.title} className="absolute inset-0 h-full w-full object-cover opacity-40" />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/85 to-background/20" />
                <div className="relative max-w-xl p-6 sm:p-10">
                  <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                    <Star className="h-2.5 w-2.5 fill-primary" /> Featured
                  </span>
                  <h1 className="text-xl font-semibold leading-tight tracking-tight sm:text-3xl">{hero.title}</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {[hero.year, hero.genre, hero.type === "series" ? "Series" : "Movie"].filter(Boolean).join(" · ")}
                  </p>
                  <Link
                    to={`/plex/${hero.id}`}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-5 py-2.5 text-sm font-semibold text-primary-foreground"
                  >
                    <Play className="h-4 w-4 fill-current" /> Watch now
                  </Link>
                </div>
              </section>
            )}

            {rows.map((row) => (
              <PlexRow key={row.id} title={row.title} items={row.items} />
            ))}

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Catalog and video links come from the ElitePlex source (MovieBox). This app does not host, upload
              or store any video file.
            </p>
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}