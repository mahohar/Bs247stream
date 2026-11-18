import { useEffect, useState } from "react";
import { Loader2, Star, X } from "lucide-react";
import { getDetails, getSeason, img } from "@/lib/tmdbClient";
import CinemaPlayer from "@/components/cinema/CinemaPlayer";
import WatchGate from "@/components/watch/WatchGate";
import { Image } from "@/components/ui/image";

export default function CinePlayerPanel({ type, id, onClose }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [episodes, setEpisodes] = useState([]);

  useEffect(() => {
    let alive = true;
    setDetails(null);
    setLoading(true);
    setError("");
    setSeason(1);
    setEpisode(1);
    getDetails(type, id)
      .then((d) => alive && setDetails(d))
      .catch((e) => alive && setError(e.message || "This title could not be loaded."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [type, id]);

  useEffect(() => {
    if (type !== "tv") return undefined;
    let alive = true;
    setEpisodes([]);
    getSeason(id, season)
      .then((d) => alive && setEpisodes(d.episodes || []))
      .catch(() => alive && setEpisodes([]));
    return () => {
      alive = false;
    };
  }, [type, id, season]);

  const title = details?.title || "Player";

  return (
    <section className="neon-panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="flex min-w-0 items-center gap-3">
          {details?.poster_path && (
            <Image
              src={img(details.poster_path, "w185")}
              alt={title}
              className="hidden h-16 w-11 shrink-0 rounded-lg border border-white/[0.08] object-cover sm:block"
            />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold leading-tight tracking-tight sm:text-lg">
              {loading ? "Loading…" : title}
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
              {Number(details?.vote_average) > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                  {Number(details.vote_average).toFixed(1)}
                </span>
              )}
              {details && <span>{String(details.release_date || "").slice(0, 4)}</span>}
              {type === "tv" ? <span>S{season} · E{episode}</span> : <span>Movie</span>}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close player"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-3 sm:px-4">
        {loading && (
          <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-white/10 bg-black/40">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}

        {!loading && error && (
          <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-xs text-rose-200">{error}</p>
        )}

        {!loading && details && (
          <WatchGate label={`Watch ${title}${type === "tv" ? ` S${season} E${episode}` : ""}`}>
            <CinemaPlayer
              key={`${type}:${id}`}
              type={type}
              id={id}
              season={season}
              episode={episode}
              title={title}
            />
          </WatchGate>
        )}
      </div>

      {!loading && details && type === "tv" && (
        <div className="mt-3 space-y-2 px-3 sm:px-4">
          <div className="flex flex-wrap gap-1.5">
            {(details.seasons || []).map((s) => (
              <button
                key={s.season_number}
                type="button"
                onClick={() => {
                  setSeason(s.season_number);
                  setEpisode(1);
                }}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  season === s.season_number
                    ? "bg-primary text-primary-foreground"
                    : "bg-white/[0.05] text-muted-foreground hover:bg-white/10 hover:text-foreground"
                }`}
              >
                {s.name || `Season ${s.season_number}`}
              </button>
            ))}
          </div>
          {episodes.length > 0 && (
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 lg:grid-cols-10">
              {episodes.map((ep) => (
                <button
                  key={ep.episode_number}
                  type="button"
                  onClick={() => setEpisode(ep.episode_number)}
                  title={ep.name}
                  className={`rounded-lg px-1 py-2 text-[11px] font-semibold transition-colors ${
                    episode === ep.episode_number
                      ? "bg-primary text-primary-foreground"
                      : "border border-white/10 bg-white/[0.03] text-foreground/80 hover:border-primary/40 hover:text-primary"
                  }`}
                >
                  E{ep.episode_number}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && details && (
        <p className="px-3 pb-3 pt-2 text-[11px] leading-relaxed text-muted-foreground sm:px-4 sm:pb-4">
          If a server is slow or blank, tap another server above. Switching a server restarts playback.
        </p>
      )}
    </section>
  );
}