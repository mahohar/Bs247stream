import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { getDetails } from "@/lib/tmdbClient";
import { downloadPath, titlePath } from "@/lib/nxClient";
import PlexHeader from "@/components/plex/PlexHeader";
import WatchGate from "@/components/watch/WatchGate";
import ShareButton from "@/components/ShareButton";
import NxPlayer from "@/components/plex/NxPlayer";
import NxSeasonPicker from "@/components/plex/NxSeasonPicker";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function PlexWatch() {
  const { type, id } = useParams();
  const mediaType = type === "tv" ? "tv" : "movie";
  const [params, setParams] = useSearchParams();
  const season = Number(params.get("s")) || 1;
  const episode = Number(params.get("e")) || 1;

  const [data, setData] = useState(null);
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

  const pick = (nextSeason, nextEpisode) => setParams({ s: String(nextSeason), e: String(nextEpisode) });

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />
        <Seo
          title={
            data
              ? `Watch ${data.title}${mediaType === "tv" ? ` Season ${season} Episode ${episode}` : ""} Online`
              : "Watch Movies and Series Online"
          }
          description={
            data
              ? `Watch ${data.title} online in HD on bs247 — free streaming with a built-in player and download links.`
              : "Stream movies and web series online on bs247 with a built-in HD player."
          }
          path={`/plex/watch/${mediaType}/${id}`}
          type="video.movie"
        />

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading player…
          </div>
        ) : error || !data ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-6 text-center text-sm text-destructive">
            {error || "Title not found."}{" "}
            <Link to="/plex" className="underline underline-offset-4">Back to catalog</Link>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <Link
                  to={titlePath({ type: mediaType, id: data.id })}
                  className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="h-3 w-3" /> {data.title}
                </Link>
                <h1 className="mt-1 truncate text-base font-semibold tracking-tight sm:text-xl">
                  {data.title}
                  {mediaType === "tv" ? ` · S${season} E${episode}` : ""}
                </h1>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <ShareButton
                  path={`/plex/watch/${mediaType}/${data.id}${mediaType === "tv" ? `?s=${season}&e=${episode}` : ""}`}
                  title={`Watch ${data.title} on bs247`}
                />
                <Link
                  to={downloadPath(mediaType, data.id, season, episode)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:text-sm"
                >
                  <Download className="h-4 w-4" /> Download links
                </Link>
              </div>
            </div>

            <WatchGate
              label={`Watch ${data.title}${mediaType === "tv" ? ` S${season} E${episode}` : ""}`}
            >
              <NxPlayer
                type={mediaType}
                id={data.id}
                season={season}
                episode={episode}
                title={data.title}
              />
            </WatchGate>

            {mediaType === "tv" && (
              <NxSeasonPicker
                detailId={data.id}
                seasons={data.seasons || []}
                season={season}
                episode={episode}
                onSelect={pick}
              />
            )}

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              If a server stops working, switch it from the player controls. Streams are served by a third-party
              player; nothing is hosted on this site.
            </p>
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}