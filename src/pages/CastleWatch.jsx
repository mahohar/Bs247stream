import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2, PlayCircle, SkipForward, Star, Subtitles } from "lucide-react";
import { getDetails, getSeason, img } from "@/lib/tmdbClient";
import { castleWatchPath, runtimeLabel } from "@/lib/castleClient";
import CastleNav from "@/components/castle/CastleNav";
import CastleQualityPanel from "@/components/castle/CastleQualityPanel";
import NxPlayer from "@/components/plex/NxPlayer";
import WatchGate from "@/components/watch/WatchGate";
import ShareButton from "@/components/ShareButton";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function CastleWatch() {
  const { type, id } = useParams();
  const mediaType = type === "tv" ? "tv" : "movie";
  const [params, setParams] = useSearchParams();
  const season = Number(params.get("s")) || 1;
  const episode = Number(params.get("e")) || 1;

  const [data, setData] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    getDetails(mediaType, id)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message || "Title not found."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [mediaType, id]);

  useEffect(() => {
    if (mediaType !== "tv") {
      setEpisodes([]);
      return;
    }
    let alive = true;
    getSeason(id, season)
      .then((d) => alive && setEpisodes(d.episodes || []))
      .catch(() => alive && setEpisodes([]));
    return () => {
      alive = false;
    };
  }, [mediaType, id, season]);

  const pick = (nextSeason, nextEpisode) => setParams({ s: String(nextSeason), e: String(nextEpisode) });
  const next = mediaType === "tv" ? episodes.find((e) => e.episode_number === episode + 1) : null;
  const audio = (data?.spoken_languages || []).map((l) => l.english_name || l.name).filter(Boolean);

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <CastleNav />
        <Seo
          title={
            data
              ? `Castle — Watch ${data.title}${mediaType === "tv" ? ` Season ${season} Episode ${episode}` : ""}`
              : "Castle Player"
          }
          description={
            data
              ? `Watch ${data.title} on Castle in HD, with every available quality and download source in one place.`
              : "Castle player on bs247."
          }
          path={`/castle/watch/${mediaType}/${id}`}
          type="video.movie"
        />

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading player…
          </div>
        ) : error || !data ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-6 text-center text-sm text-destructive">
            {error || "Title not found."}{" "}
            <Link to="/castle" className="underline underline-offset-4">Back to Castle</Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <Link to="/castle" className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                  <ArrowLeft className="h-3 w-3" /> Castle
                </Link>
                <h1 className="mt-1 truncate text-base font-semibold tracking-tight sm:text-xl">
                  {data.title}
                  {mediaType === "tv" ? ` · S${season} E${episode}` : ""}
                </h1>
              </div>
              <ShareButton
                path={`/castle/watch/${mediaType}/${data.id}${mediaType === "tv" ? `?s=${season}&e=${episode}` : ""}`}
                title={`Watch ${data.title} on Castle`}
              />
            </div>

            <WatchGate label={`Watch ${data.title}${mediaType === "tv" ? ` S${season} E${episode}` : ""}`}>
              <NxPlayer type={mediaType} id={data.id} season={season} episode={episode} title={data.title} />
            </WatchGate>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              {data.vote_average > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 font-semibold text-amber-300">
                  <Star className="h-3 w-3 fill-amber-300" /> {Number(data.vote_average).toFixed(1)}
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-semibold text-muted-foreground">
                {String(data.release_date || data.first_air_date || "").slice(0, 4)}
              </span>
              {data.runtime > 0 && (
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-semibold text-muted-foreground">
                  {runtimeLabel(data.runtime)}
                </span>
              )}
              {(data.genres || []).slice(0, 3).map((g) => (
                <span key={g.id} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-semibold text-muted-foreground">
                  {g.name}
                </span>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-4">
                <CastleQualityPanel type={mediaType} id={data.id} season={season} episode={episode} />

                {next && (
                  <button
                    onClick={() => pick(season, next.episode_number)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-accent/30 bg-accent/10 px-3.5 py-3 text-left transition-colors hover:border-accent/60"
                  >
                    <SkipForward className="h-5 w-5 shrink-0 text-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-accent">Up next</span>
                      <span className="block truncate text-xs font-semibold text-foreground">
                        E{next.episode_number} · {next.name || "Next episode"}
                      </span>
                    </span>
                    <PlayCircle className="h-5 w-5 shrink-0 text-accent" />
                  </button>
                )}
              </div>

              <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                {audio.length > 0 && (
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                      <Subtitles className="h-3.5 w-3.5" /> Audio
                    </p>
                    <p className="mt-1 text-[11px] text-foreground/80">{audio.join(" · ")}</p>
                  </div>
                )}
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Story</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {data.overview || "No description available for this title."}
                  </p>
                </div>
              </div>
            </div>

            {mediaType === "tv" && episodes.length > 0 && (
              <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Season</span>
                  {(data.seasons || []).map((s) => (
                    <button
                      key={s.season_number}
                      onClick={() => pick(s.season_number, 1)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                        Number(season) === s.season_number
                          ? "bg-accent/15 text-accent"
                          : "bg-white/[0.04] text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {s.season_number}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {episodes.map((e) => (
                    <button
                      key={e.episode_number}
                      onClick={() => pick(season, e.episode_number)}
                      className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        Number(episode) === e.episode_number
                          ? "bg-accent/10 ring-1 ring-accent/40"
                          : "bg-white/[0.03] hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="relative h-10 w-16 shrink-0 overflow-hidden rounded-md bg-white/[0.06]">
                        {e.still_path && (
                          <img src={img(e.still_path, "w185")} alt="" loading="lazy" className="h-full w-full object-cover" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11px] font-semibold text-foreground">
                          E{e.episode_number} · {e.name || "Episode"}
                        </span>
                        <span className="block truncate text-[10px] text-muted-foreground">
                          {e.air_date || ""} {e.runtime ? `· ${e.runtime}m` : ""}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Castle uses a third-party player and third-party file hosts. Nothing is hosted on this site.
            </p>
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}