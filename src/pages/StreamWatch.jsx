import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Star, Calendar, Clock, Loader2, Info, Tv } from "lucide-react";
import { getDetails, getSeason, img } from "@/lib/tmdbClient";
import { SERVERS, buildServerUrl } from "@/lib/streamServers";
import StreamPlayer from "@/components/stream/StreamPlayer";
import ServerPicker from "@/components/stream/ServerPicker";
import EpisodePicker from "@/components/stream/EpisodePicker";
import MediaRow from "@/components/stream/MediaRow";
import SiteFooter from "@/components/SiteFooter";

export default function StreamWatch() {
  const { type, id } = useParams();
  const [params, setParams] = useSearchParams();
  const season = Math.max(Number(params.get("s")) || 1, 1);
  const episode = Math.max(Number(params.get("e")) || 1, 1);

  const [details, setDetails] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [epsLoading, setEpsLoading] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("Premium");
  const [active, setActive] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const isTv = type === "tv";

  useEffect(() => {
    setDetails(null);
    setError("");
    getDetails(isTv ? "tv" : "movie", id)
      .then(setDetails)
      .catch((e) => setError(e.code === "not_configured" ? "TMDB key is not configured." : e.message));
  }, [type, id, isTv]);

  useEffect(() => {
    setActive(0);
  }, [category]);

  useEffect(() => {
    if (!isTv || !id) return;
    setEpsLoading(true);
    getSeason(id, season)
      .then((d) => setEpisodes(d.episodes || []))
      .catch(() => setEpisodes([]))
      .finally(() => setEpsLoading(false));
  }, [isTv, id, season]);

  const list = useMemo(() => SERVERS.filter((s) => s.cat === category), [category]);
  const server = list[active] || list[0] || SERVERS[0];
  const src = buildServerUrl(server, isTv ? "tv" : "movie", id, season, episode);

  const setEpisode = (ep) => setParams({ s: String(season), e: String(ep) });
  const setSeasonNum = (sn) => setParams({ s: String(sn), e: "1" });

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center px-6">
        <div className="text-center space-y-3">
          <p className="text-sm text-rose-300">{error}</p>
          <Link to="/stream" className="text-sm text-sky-400 hover:underline">Back to Stream</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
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
        <div className="mb-4">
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

        {/* Player */}
        <StreamPlayer
          src={`${src}${reloadKey ? `${src.includes("?") ? "&" : "?"}r=${reloadKey}` : ""}`}
          title={details?.title || "Player"}
          loading={!details}
          onReload={() => setReloadKey((k) => k + 1)}
        />

        <div className="mt-3 flex items-start gap-2 text-[11px] text-slate-500 border border-slate-800 rounded-xl px-3.5 py-3">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-sky-400" />
          <p>
            Currently playing on <b className="text-slate-300">{server?.n}</b>. If a server does not load
            or shows too many ads, pick another server or category below. Players are third-party — this
            app does not host any video.
          </p>
        </div>

        <div className="mt-6 space-y-6">
          <ServerPicker
            category={category}
            onCategory={setCategory}
            active={active}
            onActive={setActive}
          />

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