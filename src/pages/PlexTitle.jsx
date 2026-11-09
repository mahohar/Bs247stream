import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download, Loader2, Play, Star } from "lucide-react";
import { getDetails } from "@/lib/tmdbClient";
import { downloadPath, toCards, watchPath } from "@/lib/nxClient";
import { Image } from "@/components/ui/image";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexRow from "@/components/plex/PlexRow";
import WatchlistButton from "@/components/stream/WatchlistButton";
import ShareButton from "@/components/ShareButton";
import SiteFooter from "@/components/SiteFooter";
import Seo, { SITE_ORIGIN } from "@/components/Seo";
import JsonLd from "@/components/JsonLd";

const backdrop = (path) => (path ? `https://image.tmdb.org/t/p/w1280${path}` : "");
const poster = (path) => (path ? `https://image.tmdb.org/t/p/w500${path}` : "");
const ogImage = (path) => (path ? `https://image.tmdb.org/t/p/w780${path}` : "");

export default function PlexTitle() {
  const { type, id } = useParams();
  const mediaType = type === "tv" ? "tv" : "movie";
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

  // Google ke liye Movie / TVSeries structured data
  const structuredData = useMemo(() => {
    if (!data) return null;
    const ld = {
      "@context": "https://schema.org",
      "@type": mediaType === "tv" ? "TVSeries" : "Movie",
      name: data.title,
      url: `${SITE_ORIGIN}/plex/${mediaType}/${data.id}`,
      image: ogImage(data.poster_path) || undefined,
      description: data.overview || undefined,
      datePublished: data.release_date || undefined,
      genre: data.genres?.length ? data.genres : undefined,
    };
    if (data.vote_average > 0 && data.vote_count > 0) {
      ld.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: Number(data.vote_average).toFixed(1),
        ratingCount: data.vote_count,
        bestRating: 10,
      };
    }
    return ld;
  }, [data, mediaType]);

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading title…
          </div>
        ) : error || !data ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-6 text-center text-sm text-destructive">
            {error || "Title not found."}{" "}
            <Link to="/plex" className="underline underline-offset-4">Back to catalog</Link>
          </div>
        ) : (
          <div className="space-y-8">
            <Seo
              title={`${data.title}${data.release_date ? ` (${data.release_date.slice(0, 4)})` : ""} — Watch Online Free in HD`}
              description={
                data.overview
                  ? `Watch ${data.title}${data.release_date ? ` (${data.release_date.slice(0, 4)})` : ""} online free in HD on bs247 — ${data.overview.slice(0, 140)}`
                  : `Watch ${data.title} online free in HD on bs247, with download links in every quality.`
              }
              image={ogImage(data.poster_path)}
              path={`/plex/${mediaType}/${data.id}`}
              type={mediaType === "tv" ? "video.tv_show" : "video.movie"}
            />
            <JsonLd data={structuredData} />
            <section className="relative overflow-hidden rounded-3xl border border-white/10">
              <Image src={backdrop(data.backdrop_path)} alt={data.title} className="absolute inset-0 h-full w-full object-cover opacity-25" />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/90 to-background/30" />
              <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:p-7">
                <Image
                  src={poster(data.poster_path)}
                  alt={data.title}
                  className="h-44 w-32 shrink-0 rounded-xl border border-white/10 object-cover sm:h-64 sm:w-44"
                />
                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                    <Link to="/plex" className="inline-flex items-center gap-1 hover:text-foreground">
                      <ArrowLeft className="h-3 w-3" /> Catalog
                    </Link>
                    <span>·</span>
                    <span className="uppercase tracking-wider">{mediaType === "tv" ? "Series" : "Movie"}</span>
                  </div>
                  <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">{data.title}</h1>
                  {data.tagline && <p className="mt-1 text-xs italic text-muted-foreground">{data.tagline}</p>}
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    {data.vote_average > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                        <Star className="h-3 w-3 fill-amber-300" /> {Number(data.vote_average).toFixed(1)}
                      </span>
                    )}
                    {data.release_date && <span>{data.release_date.slice(0, 4)}</span>}
                    {data.runtime > 0 && <span>{data.runtime} min</span>}
                    {data.number_of_seasons > 0 && <span>{data.number_of_seasons} season{data.number_of_seasons > 1 ? "s" : ""}</span>}
                    {data.genres?.length > 0 && <span className="truncate">{data.genres.slice(0, 3).join(" · ")}</span>}
                  </div>

                  {data.overview && (
                    <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">{data.overview}</p>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link
                      to={watchPath(mediaType, data.id)}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-5 py-2.5 text-sm font-semibold text-primary-foreground"
                    >
                      <Play className="h-4 w-4 fill-current" /> Watch now
                    </Link>
                    <Link
                      to={downloadPath(mediaType, data.id)}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Download className="h-4 w-4" /> Download links
                    </Link>
                    <WatchlistButton
                      mediaType={mediaType}
                      mediaId={data.id}
                      title={data.title}
                      posterPath={data.poster_path}
                      voteAverage={data.vote_average}
                      releaseDate={data.release_date}
                    />
                    <ShareButton
                      path={`/plex/${mediaType}/${data.id}`}
                      title={`${data.title} on bs247`}
                    />
                  </div>
                </div>
              </div>
            </section>

            {mediaType === "tv" && data.seasons?.length > 0 && (
              <section>
                <h2 className="mb-2.5 text-sm font-semibold sm:text-base">Seasons</h2>
                <div className="flex flex-wrap gap-1.5">
                  {data.seasons.map((s) => (
                    <Link
                      key={s.season_number}
                      to={watchPath("tv", data.id, s.season_number, 1)}
                      className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      S{s.season_number} · {s.episode_count} ep
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {data.cast?.length > 0 && (
              <section>
                <h2 className="mb-2.5 text-sm font-semibold sm:text-base">Cast</h2>
                <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
                  {data.cast.map((c) => (
                    <div key={c.id} className="w-[84px] shrink-0 text-center">
                      <Image
                        src={poster(c.profile_path)}
                        alt={c.name}
                        className="mx-auto h-24 w-[74px] rounded-xl border border-white/10 object-cover"
                      />
                      <p className="mt-1.5 line-clamp-2 text-[10px] font-medium leading-tight">{c.name}</p>
                      <p className="line-clamp-1 text-[9px] text-muted-foreground">{c.character}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <PlexRow title="More like this" items={toCards(data.recommendations)} />
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}