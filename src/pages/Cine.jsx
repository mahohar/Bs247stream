import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Flame, Loader2, Sparkles } from "lucide-react";
import { getHome, searchMedia } from "@/lib/tmdbClient";
import CineSearchBar from "@/components/cine/CineSearchBar";
import CineResultCard from "@/components/cine/CineResultCard";
import CinePlayerPanel from "@/components/cine/CinePlayerPanel";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

const cards = (list) => (list || []).filter((r) => r && r.id && (r.poster_path || r.backdrop_path));

export default function Cine() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const type = params.get("type") || "";
  const id = params.get("id") || "";

  const [text, setText] = useState(query);
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [home, setHome] = useState(null);

  useEffect(() => {
    setText(query);
  }, [query]);

  useEffect(() => {
    let alive = true;
    if (!query) {
      setResults(null);
      setSearching(false);
      return undefined;
    }
    setSearching(true);
    setError("");
    searchMedia(query, 1)
      .then((data) => alive && setResults(cards(data.results)))
      .catch((e) => {
        if (!alive) return;
        setError(e.message || "Search failed.");
        setResults([]);
      })
      .finally(() => alive && setSearching(false));
    return () => {
      alive = false;
    };
  }, [query]);

  useEffect(() => {
    if (query) return;
    let alive = true;
    getHome()
      .then((d) => alive && setHome(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [query]);

  const submit = (e) => {
    e.preventDefault();
    const term = text.trim();
    const next = new URLSearchParams();
    if (term) next.set("q", term);
    setParams(next);
  };

  const clear = () => {
    setText("");
    setParams({});
  };

  const select = (mediaType, mediaId) => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    next.set("type", mediaType);
    next.set("id", String(mediaId));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closePlayer = () => {
    const next = new URLSearchParams();
    if (query) next.set("q", query);
    setParams(next);
  };

  const trending = cards(home?.trending).slice(0, 18);
  const list = query ? results : trending;

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title="Cine — Search and Play Instantly"
        description="Search any movie or series on Bs247 Cine and start playback right away, with multiple streaming servers to switch between."
        path="/cine"
      />

      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <header className="flex items-center justify-between gap-3 py-4">
          <div>
            <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Cine</span>
            <p className="text-xs text-muted-foreground/80">Search · play · switch servers</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
            <Sparkles className="h-3 w-3" /> Multi-server
          </span>
        </header>

        <CineSearchBar
          value={text}
          onChange={setText}
          onSubmit={submit}
          onClear={clear}
          busy={searching}
        />

        {error && (
          <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </p>
        )}

        {type && id && (
          <div className="mt-4">
            <CinePlayerPanel type={type === "tv" ? "tv" : "movie"} id={id} onClose={closePlayer} />
          </div>
        )}

        <section className="mt-6 space-y-3">
          <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold tracking-tight sm:text-base">
            {query ? <Sparkles className="h-4 w-4 text-primary" /> : <Flame className="h-4 w-4 text-primary" />}
            {query ? `Results for “${query}”` : "Trending now"}
          </h2>

          {searching && (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Searching…
            </div>
          )}

          {!searching && query && results && results.length === 0 && (
            <p className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-xs text-muted-foreground">
              Nothing matched “{query}”. Try a different title.
            </p>
          )}

          {!searching && list && list.length > 0 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {list.map((item) => (
                <CineResultCard key={`${item.media_type}-${item.id}`} item={item} onSelect={select} />
              ))}
            </div>
          )}
        </section>

        <p className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[11px] leading-relaxed text-muted-foreground">
          Tap a poster to open the player here. Pick another server if the picture is slow or blank.
          Quality, subtitles and audio tracks depend on the provider.
        </p>
      </div>

      <SiteFooter />
    </div>
  );
}