import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, Play, Star, Tv, Info, ExternalLink } from "lucide-react";
import { getAnimeDetail, getPlexContent } from "@/lib/plexClient";
import { Image } from "@/components/ui/image";
import PlexUnlockGate from "@/components/plex/PlexUnlockGate";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PlexAnimeDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [season, setSeason] = useState(1);
  const [episode, setEpisode] = useState(1);
  const [token, setToken] = useState("");
  const [servers, setServers] = useState([]);
  const [serverIndex, setServerIndex] = useState(0);
  const [contentLoading, setContentLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    setToken("");
    setServers([]);
    getAnimeDetail(id)
      .then((d) => {
        setDetail(d);
        const first = (d.seasons || [])[0];
        if (first) {
          setSeason(first.season);
          setEpisode(first.episodes?.[0]?.episode || 1);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!token || !detail) return;
    let cancelled = false;
    setContentLoading(true);
    setServers([]);
    getPlexContent(token, detail.type === "movie" ? 1 : season, detail.type === "movie" ? 1 : episode, detail.type === "movie")
      .then((d) => !cancelled && setServers(d.servers || []))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setContentLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token, detail, season, episode]);

  const currentSeason = (detail?.seasons || []).find((s) => s.season === season);
  const active = servers[serverIndex];

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading anime…
          </div>
        ) : error && !detail ? (
          <p className="py-16 text-center text-sm text-destructive">{error}</p>
        ) : (
          <>
            <div className="mb-4 flex gap-4">
              {detail?.poster && (
                <Image src={detail.poster} alt={detail.title} className="h-32 w-22 shrink-0 rounded-xl border border-white/10 object-cover sm:h-44 sm:w-32" />
              )}
              <div className="min-w-0">
                <Link to="/plex/anime" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary">
                  <ArrowLeft className="h-3 w-3" /> Anime
                </Link>
                <h1 className="mt-1 text-lg font-semibold leading-tight tracking-tight sm:text-2xl">{detail?.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  {detail?.rating > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <Star className="h-3 w-3 fill-amber-300" /> {detail.rating.toFixed(1)}
                    </span>
                  )}
                  {detail?.year && <span>{detail.year}</span>}
                  <span className="inline-flex items-center gap-1"><Tv className="h-3 w-3" /> {detail?.type === "movie" ? "Movie" : "Series"}</span>
                  {(detail?.genres || []).slice(0, 3).map((g) => (
                    <span key={g} className="rounded-full border border-white/10 px-2 py-0.5">{g}</span>
                  ))}
                </div>
              </div>
            </div>

            {!token ? (
              <PlexUnlockGate
                target={`an:${id}`}
                label={`${detail?.title || "Anime"}${detail?.type === "movie" ? "" : ` S${season} E${episode}`}`}
                onUnlocked={(t) => setToken(t)}
              />
            ) : (
              <div className="space-y-3">
                {contentLoading && (
                  <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] py-16 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading servers…
                  </div>
                )}

                {!contentLoading && !servers.length && (
                  <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-sm text-muted-foreground">
                    No server responded for this episode. Try another episode or reload.
                  </p>
                )}

                {active && (
                  <>
                    <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
                      <iframe
                        key={active.url}
                        src={active.url}
                        title={detail?.title}
                        allowFullScreen
                        referrerPolicy="no-referrer"
                        className="h-full w-full"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {servers.map((s, i) => (
                        <button
                          key={`${s.name}-${i}`}
                          onClick={() => setServerIndex(i)}
                          className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                            i === serverIndex
                              ? "border-primary/50 bg-primary/15 text-primary"
                              : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {s.name}
                          {s.lang ? ` · ${s.lang}` : ""}
                        </button>
                      ))}
                      <a
                        href={active.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary"
                      >
                        <ExternalLink className="h-3 w-3" /> Open player
                      </a>
                    </div>
                  </>
                )}
              </div>
            )}

            {detail?.type !== "movie" && detail?.seasons?.length > 0 && (
              <section className="mt-6 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Play className="h-3.5 w-3.5 text-primary" />
                  {(detail.seasons || []).map((s) => (
                    <button
                      key={s.season}
                      onClick={() => {
                        setSeason(s.season);
                        setEpisode(s.episodes?.[0]?.episode || 1);
                        setServerIndex(0);
                      }}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold ${
                        s.season === season
                          ? "border-primary/50 bg-primary/15 text-primary"
                          : "border-white/10 bg-white/[0.03] text-muted-foreground"
                      }`}
                    >
                      Season {s.season}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(currentSeason?.episodes || []).map((e) => (
                    <button
                      key={e.episode}
                      onClick={() => {
                        setEpisode(e.episode);
                        setServerIndex(0);
                      }}
                      className={`h-9 min-w-9 rounded-lg border px-2 text-[11px] font-semibold ${
                        e.episode === episode
                          ? "border-primary/60 bg-primary/15 text-primary"
                          : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {e.episode}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {detail?.overview && (
              <section className="mt-6 space-y-2">
                <h2 className="text-sm font-semibold sm:text-base">Story</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{detail.overview}</p>
              </section>
            )}

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-[11px] text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <p>Source: ElitePlex (Anime / watchanimeworld). We do not host or store any video file.</p>
            </div>

            {error && detail && <p className="mt-3 text-center text-xs text-destructive">{error}</p>}
          </>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}