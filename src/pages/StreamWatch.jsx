import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Star, Calendar, Clock, Loader2, Info, Tv, History } from "lucide-react";
import { getDetails, getSeason, img } from "@/lib/tmdbClient";
import { ALL_SERVERS, buildServerUrl } from "@/lib/streamServers";
import { useAuth } from "@/lib/AuthContext";
import { getProgress, saveProgress } from "@/lib/watchStore";
import StreamPlayer from "@/components/stream/StreamPlayer";
import HubPlayer from "@/components/stream/HubPlayer";
import ServerPicker from "@/components/stream/ServerPicker";
import HubStreamServers from "@/components/stream/HubStreamServers";
import EpisodePicker from "@/components/stream/EpisodePicker";
import WatchlistButton from "@/components/stream/WatchlistButton";
import WatchGate from "@/components/watch/WatchGate";
import MediaRow from "@/components/stream/MediaRow";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function StreamWatch() {
  const { type, id } = useParams();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const season = Math.max(Number(params.get("s")) || 1, 1);
  const episode = Math.max(Number(params.get("e")) || 1, 1);

  const [details, setDetails] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [epsLoading, setEpsLoading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [failed, setFailed] = useState([]);
  const [saved, setSaved] = useState(null);
  const [hub, setHub] = useState(null);

  const isTv = type === "tv";
  const mediaType = isTv ? "tv" : "movie";

  useEffect(() => {
    setDetails(null);
    setError("");
    getDetails(isTv ? "tv" : "movie", id)
      .then(setDetails)
      .catch((e) => setError(e.code === "not_configured" ? "TMDB key is not configured." : e.message));
  }, [type, id, isTv]);

  // Title ya episode badla to HubStream server reset
  useEffect(() => {
    setHub(null);
  }, [type, id, season, episode]);

  useEffect(() => {
    if (!isTv || !id) return;
    setEpsLoading(true);
    getSeason(id, season)
      .then((d) => setEpisodes(d.episodes || []))
      .catch(() => setEpisodes([]))
      .finally(() => setEpsLoading(false));
  }, [isTv, id, season]);

  // Pichhli baar kahan tak dekha tha
  useEffect(() => {
    if (!user || !id) return;
    getProgress(mediaType, id).then(setSaved).catch(() => {});
  }, [user?.id, mediaType, id]);

  // Continue watching — jo bhi khola, wahi progress ban jata hai
  useEffect(() => {
    if (!user || !details || !id) return;
    const ep = episodes.find((e) => e.episode_number === episode);
    saveProgress({
      mediaType,
      mediaId: id,
      title: details.title,
      posterPath: details.poster_path,
      season: isTv ? season : 1,
      episode: isTv ? episode : 1,
      episodeName: isTv ? ep?.name || "" : "",
    }).catch(() => {});
  }, [user?.id, details, id, isTv, mediaType, season, episode, episodes]);

  const list = ALL_SERVERS;
  const server = list[active] || list[0];
  const src = hub ? hub.play : buildServerUrl(server, isTv ? "tv" : "movie", id, season, episode);
  const playingName = hub ? `HubStream · ${hub.quality}` : server?.n;
  const failedKey = String(active);

  const nextIndex = useMemo(() => {
    for (let step = 1; step <= list.length; step++) {
      const idx = (active + step) % list.length;
      if (!failed.includes(String(idx))) return idx;
    }
    return null;
  }, [list, active, failed]);

  const switchToNext = () => {
    if (hub) {
      setHub(null);
      setReloadKey((k) => k + 1);
      return;
    }
    setFailed((prev) => (prev.includes(failedKey) ? prev : [...prev, failedKey]));
    if (nextIndex === null) {
      // Sab fail ho gaye — list dobara try karo
      setFailed([]);
      setActive(0);
    } else {
      setActive(nextIndex);
    }
    setReloadKey((k) => k + 1);
  };

  const setEpisode = (ep) => setParams({ s: String(season), e: String(ep) });
  const setSeasonNum = (sn) => setParams({ s: String(sn), e: "1" });

  const resume = saved && isTv && (saved.season !== season || saved.episode !== episode)
    ? { season: saved.season || 1, episode: saved.episode || 1, name: saved.episode_name || "" }
    : null;

  if (error) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-6">
        <div className="text-center space-y-3">
          <p className="text-sm text-rose-300">{error}</p>
          <Link to="/stream" className="text-sm text-sky-400 hover:underline">Back to Stream</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title={details ? `Watch ${details.title}${type === "tv" ? ` Season ${season} Episode ${episode}` : ""} Online` : "Watch Movies and Series Online"}
        description={details ? `Watch ${details.title} online in HD on Bs247 with a built-in player and multiple servers.` : "Stream movies and web series online on Bs247."}
        path={`/stream/${type}/${id}`}
      />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-16">
        <nav className="flex items-center justify-between py-5">
          <Link to="/stream" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          {details?.vote_average > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-300">
              <Star className="w-3.5 h-3.5 fill-amber-300" /> {details.vote_average.toFixed(1)}
            </span>
          )}
        </nav>

        {/* Title */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight leading-tight break-words">
              {details?.title || "Loading…"}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              {details?.release_date && (
                <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {details.release_date.slice(0, 4)}</span>
              )}
              {details?.runtime > 0 && (
                <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {details.runtime} min</span>
              )}
              {isTv && (
                <span className="inline-flex items-center gap-1"><Tv className="w-3.5 h-3.5" /> S{season} · E{episode}</span>
              )}
              {details?.genres?.slice(0, 3).map((g) => (
                <span key={g} className="border border-slate-800 rounded-full px-2 py-0.5">{g}</span>
              ))}
            </div>
          </div>

          {details && (
            <div className="flex shrink-0 items-center gap-2">
              <WatchlistButton
                mediaType={mediaType}
                mediaId={id}
                title={details.title}
                posterPath={details.poster_path}
                voteAverage={details.vote_average}
                releaseDate={details.release_date}
              />
            </div>
          )}
        </div>

        {resume && (
          <button
            onClick={() => setParams({ s: String(resume.season), e: String(resume.episode) })}
            className="mb-4 flex w-full items-center gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-left hover:bg-sky-500/15 transition-colors"
          >
            <History className="w-4 h-4 shrink-0 text-sky-300" />
            <span className="text-xs sm:text-sm text-sky-100">
              You were watching <b>S{resume.season} · E{resume.episode}</b>
              {resume.name ? ` — ${resume.name}` : ""}. Tap to resume.
            </span>
          </button>
        )}

        {/* Player — unlock ke baad hi chalta hai */}
        <WatchGate label={`Watch ${details?.title || "video"}${isTv ? ` S${season} E${episode}` : ""}`}>
          {hub ? (
            <HubPlayer key={hub.id} file={hub} memoryKey={`${mediaType}:${id}:${season}:${episode}`} onFailure={switchToNext} />
          ) : (
            <StreamPlayer
              src={`${src}${reloadKey ? `${src.includes("?") ? "&" : "?"}r=${reloadKey}` : ""}`}
              title={details?.title || "Player"}
              loading={!details}
              onReload={() => setReloadKey((k) => k + 1)}
              onNextServer={switchToNext}
              onFailure={nextIndex !== null && nextIndex !== active ? switchToNext : undefined}
              nextServerName={nextIndex !== null ? list[nextIndex]?.n : ""}
            />
          )}
        </WatchGate>

        <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-500 border border-slate-800 rounded-xl px-3.5 py-3">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-400" />
          <p>
            Currently playing on <b className="text-slate-300">{playingName}</b>. If a server does not load
            or shows too many ads, pick another server below. Players are third-party — this
            app does not host any video.
          </p>
        </div>

        <div className="mt-6 space-y-6">
          <HubStreamServers
            type={isTv ? "tv" : "movie"}
            id={id}
            season={season}
            episode={episode}
            activeId={hub?.id}
            onPlay={(s) => {
              setHub(s);
              setReloadKey((k) => k + 1);
            }}
          />

          <ServerPicker
            active={hub ? -1 : active}
            onActive={(i) => {
              setHub(null);
              setActive(i);
            }}
          />

          {isTv && !epsLoading && episodes.some(e => e.episode_number === episode+1) && <button type="button" className="text-sm font-semibold text-primary" onClick={()=>setEpisode(episode+1)}>Next episode</button>}
          {isTv && (
            <EpisodePicker
              seasons={details?.seasons}
              season={season}
              onSeason={setSeasonNum}
              episodes={episodes}
              episode={episode}
              onEpisode={setEpisode}
              loading={epsLoading}
            />
          )}

          {/* Overview */}
          {details?.overview && (
            <section className="space-y-2">
              <h2 className="text-base font-semibold">Story</h2>
              <p className="text-sm text-slate-400 leading-relaxed">{details.overview}</p>
            </section>
          )}

          {/* Cast */}
          {details?.cast?.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-base font-semibold">Cast</h2>
              <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
                {details.cast.map((c) => (
                  <div key={c.id} className="w-[84px] shrink-0 text-center">
                    {c.profile_path ? (
                      <img src={img(c.profile_path, "w200")} alt={c.name} loading="lazy" className="w-[84px] h-[84px] rounded-full object-cover border border-slate-800" />
                    ) : (
                      <div className="w-[84px] h-[84px] rounded-full bg-slate-900 border border-slate-800" />
                    )}
                    <p className="mt-1.5 text-[11px] text-slate-300 line-clamp-2">{c.name}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <MediaRow title="You may also like" items={details?.recommendations} />
        </div>

        {!details && !error && (
          <div className="flex items-center gap-2 text-sm text-slate-500 mt-6">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading details…
          </div>
        )}
      </div>

      <SiteFooter variant="dark" />
    </div>
  );
}