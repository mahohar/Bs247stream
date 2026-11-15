import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Loader2, PlayCircle, Star, TriangleAlert } from "lucide-react";
import { getDetails, getSeason, img } from "@/lib/tmdbClient";
import { cinemaSources } from "@/lib/cinemaServers";
import { getProgress, saveProgress } from "@/lib/watchStore";
import FullscreenFrame from "@/components/video/FullscreenFrame";
import ServerChips from "@/components/video/ServerChips";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

const SLOW_MS = 14000;

export default function CinemaWatch() {
  const { type: rawType, id } = useParams();
  const [params] = useSearchParams();
  const type = rawType === "tv" ? "tv" : "movie";

  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [season, setSeason] = useState(Math.max(1, Number(params.get("s")) || 1));
  const [episode, setEpisode] = useState(Math.max(1, Number(params.get("e")) || 1));
  const [episodes, setEpisodes] = useState([]);
  const [active, setActive] = useState(0);
  const [frameLoading, setFrameLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const warnTimer = useRef(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    Promise.all([getDetails(type, id), getProgress(type, id).catch(() => null)])
      .then(([d, saved]) => {
        if (!alive) return;
        setDetails(d);
        if (type === "tv" && saved) {
          setSeason(Math.max(1, Number(saved.season) || 1));
          setEpisode(Math.max(1, Number(saved.episode) || 1));
        }
      })
      .catch((e) => alive && setError(e.message || "This title could not be loaded."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [type, id]);

  useEffect(() => {
    if (type !== "tv") return undefined;
    let alive = true;
    getSeason(id, season)
      .then((d) => alive && setEpisodes(d.episodes || []))
      .catch(() => alive && setEpisodes([]));
    return () => {
      alive = false;
    };
  }, [type, id, season]);

  const sources = useMemo(() => cinemaSources(type, id, season, episode), [type, id, season, episode]);
  const src = sources[active]?.url;

  useEffect(() => {
    setFrameLoading(true);
    setSlow(false);
    clearTimeout(warnTimer.current);
    warnTimer.current = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(warnTimer.current);
  }, [src]);

  useEffect(() => {
    if (!details) return;
    saveProgress({
      mediaType: type,
      mediaId: id,
      title: details.title,
      posterPath: details.poster_path,
      season,
      episode,
      episodeName: episodes.find((e) => e.episode_number === episode)?.name || "",
    }).catch(() => {});
  }, [details, type, id, season, episode, episodes]);

  const pickEpisode = (num) => {
    setEpisode(num);
    setActive(0);
  };

  const pickSource = (index) => {
    clearTimeout(warnTimer.current);
    setActive(index);
    setSlow(false);
  };

  const title = details?.title || "Cinema HD";

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title={details ? `Watch ${details.title} in HD` : "Cinema HD player"}
        description={details?.overview || "Stream this title in HD with subtitles on Bs247 Cinema."}
        image={details?.backdrop_path ? img(details.backdrop_path, "w1280") : undefined}
        path={`/cinema/watch/${type}/${id}`}
        type="video.movie"
      />

      <div className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6">
        <div className="flex items-center justify-between gap-3 py-4">
          <Link to="/cinema" className="text-xs text-muted-foreground transition-colors hover:text-primary">
            ← Cinema HD
          </Link>
          {details && (
            <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary">
              1080p · Subtitles
            </span>
          )}
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Opening player…
          </div>
        )}

        {!loading && error && (
          <p className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-xs text-rose-200">
            {error}
          </p>
        )}

        {!loading && details && (
          <>
            <FullscreenFrame className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black">
              <div className="aspect-video w-full">
                <iframe
                  key={src}
                  src={src}
                  title={title}
                  className="h-full w-full"
                  allow="encrypted-media; autoplay *; fullscreen *"
                  allowFullScreen
                  referrerPolicy="origin"
                  onLoad={() => {
                    setFrameLoading(false);
                    clearTimeout(warnTimer.current);
                    setSlow(false);
                  }}
                />
              </div>
              {frameLoading && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/70">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Starting HD stream…
                  </span>
                </div>
              )}
            </FullscreenFrame>

            {slow && (
              <div className="mt-3 space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3">
                <p className="flex items-start gap-2 text-xs leading-relaxed text-amber-200">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  This source is slow. Switch to the next HD source — the title stays the same.
                </p>
                <button
                  type="button"
                  onClick={() => pickSource((active + 1) % sources.length)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-900"
                >
                  Try {sources[(active + 1) % sources.length]?.n}
                </button>
              </div>
            )}

            <div className="mt-3">
              <ServerChips sources={sources} active={active} onPick={pickSource} loading={frameLoading} />
            </div>

            <div className="mt-4 flex gap-4">
              {details.poster_path && (
                <img
                  src={img(details.poster_path, "w185")}
                  alt={details.title}
                  className="hidden h-40 w-28 shrink-0 rounded-xl border border-white/[0.08] object-cover sm:block"
                />
              )}
              <div className="min-w-0">
                <h1 className="text-xl font-semibold leading-tight tracking-tight sm:text-2xl">{details.title}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  {Number(details.vote_average) > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 fill-amber-300 text-amber-300" /> {details.vote_average.toFixed(1)}
                    </span>
                  )}
                  <span>{String(details.release_date || "").slice(0, 4)}</span>
                  {details.runtime > 0 && <span>{details.runtime} min</span>}
                  {(details.genres || []).slice(0, 3).join(" · ")}
                </p>
                <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {details.overview}
                </p>
              </div>
            </div>

            {type === "tv" && (
              <section className="mt-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(details.seasons || []).map((s) => (
                    <button
                      key={s.season_number}
                      type="button"
                      onClick={() => {
                        setSeason(s.season_number);
                        setEpisode(1);
                        setActive(0);
                      }}
                      className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                        season === s.season_number
                          ? "bg-primary text-primary-foreground"
                          : "bg-white/[0.05] text-muted-foreground hover:bg-white/[0.1] hover:text-foreground"
                      }`}
                    >
                      {s.name || `Season ${s.season_number}`}
                    </button>
                  ))}
                </div>
                {episodes.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
                    {episodes.map((ep) => (
                      <button
                        key={ep.episode_number}
                        type="button"
                        onClick={() => pickEpisode(ep.episode_number)}
                        title={ep.name}
                        className={`rounded-lg px-2 py-2 text-[11px] font-semibold transition-colors ${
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
              </section>
            )}

            <div className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                <PlayCircle className="h-3 w-3" /> How this player works
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Vidy HD gives 1080p picture with built-in subtitles and audio tracks. If it does not start,
                pick another source above — the movie or episode stays the same and there is no reload.
              </p>
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}