import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookMarked, Clock, Loader2, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { plexPath } from "@/lib/plexClient";
import { Image } from "@/components/ui/image";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";

const poster = (path) => (!path ? "" : path.startsWith("http") ? path : `https://image.tmdb.org/t/p/w500${path}`);

function toItem(record) {
  return {
    provider: "mb",
    id: String(record.media_id),
    title: record.title,
    cover: poster(record.poster_path),
    year: String(record.release_date || "").slice(0, 4),
    rating: Number(record.vote_average) || 0,
    type: record.media_type === "tv" ? "series" : "movie",
  };
}

export default function PlexLibrary() {
  const [saved, setSaved] = useState([]);
  const [progress, setProgress] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const [list, watching] = await Promise.all([
      base44.entities.Watchlist.list("-created_date", 60).catch(() => []),
      base44.entities.WatchProgress.list("-updated_date", 12).catch(() => []),
    ]);
    setSaved(Array.isArray(list) ? list : []);
    setProgress(Array.isArray(watching) ? watching : []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    setSaved((prev) => prev.filter((r) => r.id !== id));
    await base44.entities.Watchlist.delete(id).catch(() => {});
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">My library</h1>
        <p className="mb-5 text-[11px] text-muted-foreground sm:text-xs">
          Your saved titles and where you left off — synced to your account.
        </p>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading your library…
          </div>
        ) : (
          <div className="space-y-9">
            {progress.length > 0 && (
              <section>
                <h2 className="mb-2.5 inline-flex items-center gap-1.5 text-sm font-semibold sm:text-base">
                  <Clock className="h-4 w-4 text-primary" /> Continue watching
                </h2>
                <div className="grid gap-2 sm:grid-cols-2">
                  {progress.map((p) => (
                    <Link
                      key={p.id}
                      to={`/plex/${p.media_id}${p.media_type === "tv" ? `?s=${p.season || 1}&e=${p.episode || 1}` : ""}`}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 transition-colors hover:border-primary/40"
                    >
                      <Image
                        src={poster(p.poster_path)}
                        alt={p.title}
                        className="h-16 w-11 shrink-0 rounded-lg object-cover"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold">{p.title}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">
                          {p.media_type === "tv" ? `S${p.season || 1} · E${p.episode || 1}` : "Movie"}
                          {p.episode_name ? ` · ${p.episode_name}` : ""}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section>
              <h2 className="mb-2.5 inline-flex items-center gap-1.5 text-sm font-semibold sm:text-base">
                <BookMarked className="h-4 w-4 text-primary" /> My list
              </h2>
              {saved.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 py-14 text-center text-sm text-muted-foreground">
                  Nothing saved yet. Tap “Watchlist” on any title to keep it here.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {saved.map((record) => {
                    const item = toItem(record);
                    return (
                      <div
                        key={record.id}
                        className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5"
                      >
                        <Link to={plexPath(item)} className="flex min-w-0 flex-1 items-center gap-3">
                          <Image src={item.cover} alt={item.title} className="h-20 w-14 shrink-0 rounded-lg object-cover" />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-semibold">{item.title}</span>
                            <span className="block text-[11px] text-muted-foreground">
                              {[item.year, item.type === "series" ? "Series" : "Movie"].filter(Boolean).join(" · ")}
                            </span>
                          </span>
                        </Link>
                        <button
                          onClick={() => remove(record.id)}
                          aria-label="Remove from list"
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}