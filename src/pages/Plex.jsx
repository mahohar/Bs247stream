import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Search, Loader2, Info, Clapperboard, FolderOpen, ArrowLeft, Flame, CalendarClock, Trophy } from "lucide-react";
import { getPlexShelves } from "@/lib/plexClient";
import PlexRow from "@/components/plex/PlexRow";
import PlexHero from "@/components/plex/PlexHero";
import PlexSearchResults from "@/components/plex/PlexSearchResults";
import SiteFooter from "@/components/SiteFooter";

const TABS = [
  { id: "all", label: "All" },
  { id: "movie", label: "Movies" },
  { id: "series", label: "Series" },
];

export default function Plex() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const query = params.get("q") || "";
  const tab = params.get("tab") || "all";

  const [data, setData] = useState({ rows: [], comingSoon: [], hero: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState(query);

  useEffect(() => setText(query), [query]);

  useEffect(() => {
    setLoading(true);
    getPlexShelves()
      .then((d) => setData({ rows: d.rows || [], comingSoon: d.comingSoon || [], hero: d.hero || [] }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const topRated = useMemo(() => {
    const seen = new Set();
    const all = [];
    for (const row of data.rows) {
      for (const item of row.items) {
        if (seen.has(item.id) || !item.rating) continue;
        seen.add(item.id);
        all.push(item);
      }
    }
    return all.sort((a, b) => b.rating - a.rating).slice(0, 18);
  }, [data.rows]);

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const surprise = () => {
    const pool = data.rows.flatMap((r) => r.items);
    if (!pool.length) return;
    navigate(`/plex/${pool[Math.floor(Math.random() * pool.length)].id}`);
  };

  const submit = (e) => {
    e.preventDefault();
    const q = text.trim();
    setParams(q ? { q, tab } : {});
  };

  const pickTab = (id) => setParams(query ? { q: query, tab: id } : { tab: id });

  const quickLinks = [
    { id: "sec-top", label: "Top rated", icon: Trophy },
    ...data.rows.slice(0, 6).map((row, i) => ({ id: `sec-${i}`, label: row.title })),
    ...(data.comingSoon.length ? [{ id: "sec-soon", label: "Coming soon", icon: CalendarClock }] : []),
  ];

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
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

        <form onSubmit={submit} className="relative mb-3">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search a movie or series…"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] py-3.5 pl-11 pr-24 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
          />
          <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground">
            Search
          </button>
        </form>

        <div className="mb-5 flex flex-wrap gap-1.5">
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
              <h1 className="inline-flex items-center gap-1.5 text-sm font-semibold sm:text-base">
                <Flame className="h-4 w-4 text-primary" /> Results for "{query}"
              </h1>
              <Link to="/plex" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary">
                <ArrowLeft className="h-3 w-3" /> Back
              </Link>
            </div>
            <PlexSearchResults query={query} tab={tab} />
          </section>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading catalog…
          </div>
        ) : (
          <div className="space-y-8">
            <PlexHero hero={data.hero} onSurprise={surprise} />

            <div className="flex flex-wrap gap-1.5">
              {quickLinks.map((q) => (
                <button
                  key={q.id}
                  onClick={() => jumpTo(q.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  {q.icon ? <q.icon className="h-3 w-3" /> : null}
                  {q.label}
                </button>
              ))}
            </div>

            {topRated.length > 0 && (
              <div id="sec-top" className="scroll-mt-20">
                <PlexRow title="Top rated right now" items={topRated} />
              </div>
            )}

            {data.rows.map((row, index) => (
              <div key={row.id} id={`sec-${index}`} className="scroll-mt-20">
                <PlexRow title={row.title} items={row.items} />
              </div>
            ))}

            {data.comingSoon.length > 0 && (
              <div id="sec-soon" className="scroll-mt-20">
                <PlexRow title="Coming soon" items={data.comingSoon} />
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Every section above is live from the ElitePlex source (MovieBox). This app does not host, upload
              or store any video file.
            </p>
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}