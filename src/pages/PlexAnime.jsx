import { useEffect, useState } from "react";
import { Sparkles, Loader2, Info } from "lucide-react";
import { getAnimeHome } from "@/lib/plexClient";
import AnimeRow from "@/components/plex/AnimeRow";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PlexAnime() {
  const [data, setData] = useState({ rows: [], genres: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAnimeHome()
      .then((d) => setData({ rows: d.rows || [], genres: d.genres || [] }))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <div className="mb-5 rounded-2xl border border-white/10 bg-gradient-to-r from-accent/15 to-primary/10 px-4 py-5 sm:px-6">
          <h1 className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight sm:text-2xl">
            <Sparkles className="h-5 w-5 text-accent" /> Anime
          </h1>
          <p className="mt-1 text-[11px] text-muted-foreground sm:text-xs">
            Hindi, English and Japanese audio — new episodes and movies added daily.
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading anime…
          </div>
        ) : (
          <div className="space-y-7">
            {data.rows.map((row) => (
              <AnimeRow key={row.id} title={row.title} items={row.items} />
            ))}
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}