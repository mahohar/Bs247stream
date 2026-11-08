import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Star, Loader2, Calendar, Clock, Tv, Info } from "lucide-react";
import { getPlexDetail, getPlexSeasons, getPlexContent } from "@/lib/plexClient";
import PlexPlayer from "@/components/plex/PlexPlayer";
import PlexEpisodes from "@/components/plex/PlexEpisodes";
import PlexUnlockGate from "@/components/plex/PlexUnlockGate";
import { Image } from "@/components/ui/image";
import SiteFooter from "@/components/SiteFooter";

export default function PlexWatch() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const season = Math.max(Number(params.get("s")) || 1, 1);
  const episode = Math.max(Number(params.get("e")) || 1, 1);

  const [detail, setDetail] = useState(null);
  const [seasons, setSeasons] = useState([]);
  const [streams, setStreams] = useState([]);
  const [best, setBest] = useState("");
  const [loading, setLoading] = useState(true);
  const [streamLoading, setStreamLoading] = useState(false);
  const [error, setError] = useState("");
  const [unlockToken, setUnlockToken] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setDetail(null);
    setError("");
    getPlexDetail(id)
      .then(async (d) => {
        if (cancelled) return;
        setDetail(d);
        if (d.isSeries) {
          const s = await getPlexSeasons(id).catch(() => ({ seasons: [] }));
          if (!cancelled) setSeasons(s.seasons || []);
        }
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!detail || !unlockToken) return;
    let cancelled = false;
    setStreamLoading(true);
    setStreams([]);
    setBest("");
    const se = detail.isSeries ? season : 0;
    const ep = detail.isSeries ? episode : 0;
    getPlexContent(unlockToken, se, ep)
      .then((d) => {
        if (cancelled) return;
        setStreams(d.streams || []);
        setBest(d.best || "");
      })
      .catch(() => {})
      .finally(() => !cancelled && setStreamLoading(false));
    return () => {
      cancelled = true;
    };
  }, [detail, unlockToken, season, episode]);

  const setSeason = (sn) => setParams({ s: String(sn), e: "1" });
  const setEpisode = (ep) => setParams({ s: String(season), e: String(ep) });

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-foreground">
        <div className="space-y-3 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Link to="/plex" className="text-sm text-primary hover:underline">Back to Plex</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 pb-14">
        <nav className="flex items-center justify-between py-4">
          <Link to="/plex" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          {detail?.rating > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-300">
              <Star className="h-3.5 w-3.5 fill-amber-300" /> {detail.rating.toFixed(1)}
            </span>
          )}
        </nav>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading title…
          </div>
        ) : (
          <>
            <div className="mb-4 flex gap-4">
              {detail?.cover && (
                <Image src={detail.cover} alt={detail.title} className="h-28 w-20 shrink-0 rounded-xl border border-white/10 object-cover sm:h-36 sm:w-24" />
              )}
              <div className="min-w-0">
                <h1 className="text-lg font-semibold leading-tight tracking-tight sm:text-2xl">{detail?.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground sm:text-xs">
                  {detail?.year && <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {detail.year}</span>}
                  {detail?.duration && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {detail.duration}</span>}
                  {detail?.isSeries && <span className="inline-flex items-center gap-1"><Tv className="h-3 w-3" /> S{season} · E{episode}</span>}
                  {detail?.genre?.split(",").slice(0, 3).map((g) => (
                    <span key={g} className="rounded-full border border-white/10 px-2 py-0.5">{g.trim()}</span>
                  ))}
                </div>
              </div>
            </div>

            {!unlockToken ? (
              <PlexUnlockGate
                target={`mb:${id}`}
                label={`${detail?.title || "Plex title"}${detail?.isSeries ? ` S${season} E${episode}` : ""}`}
                onUnlocked={(t) => setUnlockToken(t)}
              />
            ) : (
              <PlexPlayer
                streams={streams}
                best={best}
                poster={detail?.cover}
                title={detail?.title || ""}
                loading={streamLoading}
              />
            )}

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-[11px] text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <p>
                If the video does not start, switch quality above. Links expire after a while — reload the page
                to get fresh ones. Source: ElitePlex (MovieBox).
              </p>
            </div>

            <div className="mt-6 space-y-6">
              {detail?.isSeries && (
                <PlexEpisodes
                  seasons={seasons}
                  season={season}
                  onSeason={setSeason}
                  episode={episode}
                  onEpisode={setEpisode}
                />
              )}

              {detail?.description && (
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold sm:text-base">Story</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">{detail.description}</p>
                </section>
              )}

              {detail?.cast?.length > 0 && (
                <section className="space-y-2">
                  <h2 className="text-sm font-semibold sm:text-base">Cast</h2>
                  <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
                    {detail.cast.map((c) => (
                      <div key={`${c.name}-${c.role}`} className="w-[84px] shrink-0 text-center">
                        {c.photo ? (
                          <Image src={c.photo} alt={c.name} loading="lazy" className="h-[84px] w-[84px] rounded-full border border-white/10 object-cover" />
                        ) : (
                          <div className="h-[84px] w-[84px] rounded-full border border-white/10 bg-white/[0.03]" />
                        )}
                        <p className="mt-1.5 line-clamp-2 text-[11px] text-foreground/80">{c.name}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}