import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Download, HardDrive, Loader2, Server } from "lucide-react";
import { getDetails } from "@/lib/tmdbClient";
import { getDownloadNodes, titlePath, watchPath } from "@/lib/nxClient";
import { getCineDownloads } from "@/lib/downloadSources";
import PlexHeader from "@/components/plex/PlexHeader";
import NxSeasonPicker from "@/components/plex/NxSeasonPicker";
import DownloadUnlockButton from "@/components/unlock/DownloadUnlockButton";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

const QUALITY_STYLE = {
  "4K": "bg-amber-400/15 text-amber-300 border-amber-400/30",
  "1080p": "bg-primary/15 text-primary border-primary/30",
  "720p": "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  "480p": "bg-white/[0.06] text-muted-foreground border-white/10",
};

export default function PlexDownloads() {
  const { type, id } = useParams();
  const mediaType = type === "tv" ? "tv" : "movie";
  const [params, setParams] = useSearchParams();
  const season = Number(params.get("s")) || 1;
  const episode = Number(params.get("e")) || 1;

  const [data, setData] = useState(null);
  const [nodes, setNodes] = useState({ providers: [], items: [], counts: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getDetails(mediaType, id)
      .then((d) => alive && setData(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [mediaType, id]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setNodes({ providers: [], items: [], counts: {} });
    getDownloadNodes({ type: mediaType, id, season, episode })
      .then((d) => alive && setNodes(d))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [mediaType, id, season, episode]);

  // Nodes khali hon to backup index se links (title milne ke baad)
  useEffect(() => {
    if (loading || nodes.items.length || !data?.title) return;
    let alive = true;
    getCineDownloads({ title: data.title, season, episode, type: mediaType })
      .then((d) => {
        if (alive && d.items.length) setNodes(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [loading, nodes.items.length, data?.title, mediaType, season, episode]);

  const pick = (nextSeason, nextEpisode) =>
    setParams({ s: String(nextSeason), e: String(nextEpisode) });

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />
        <Seo
          title={
            data
              ? `Download ${data.title}${mediaType === "tv" ? ` Season ${season} Episode ${episode}` : ""}`
              : "Download Movies and Series"
          }
          description={
            data
              ? `Download ${data.title} on Bs247 — every available quality and node in one list.`
              : "Download movies and web series on Bs247 in 4K, 1080p, 720p and 480p."
          }
          path={`/plex/download/${mediaType}/${id}`}
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={titlePath({ type: mediaType, id })}
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" /> {data?.title || "Back"}
            </Link>
            <h1 className="mt-1 text-base font-semibold tracking-tight sm:text-xl">
              Download{mediaType === "tv" ? ` · S${season} E${episode}` : ""}
            </h1>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to={watchPath(mediaType, id, season, episode)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:text-sm"
            >
              Watch instead
            </Link>
          </div>
        </div>

        {mediaType === "tv" && data?.seasons?.length > 0 && (
          <div className="mb-4">
            <NxSeasonPicker
              detailId={id}
              seasons={data.seasons}
              season={season}
              episode={episode}
              onSelect={pick}
            />
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Collecting links from every node…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-6 text-center text-sm text-destructive">
            {error}
          </div>
        ) : nodes.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-muted-foreground">
            No download links are published for this title yet.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-semibold text-muted-foreground">
                <Server className="h-3.5 w-3.5 text-primary" /> {nodes.counts.providers || nodes.providers.length} nodes checked
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-semibold text-muted-foreground">
                <HardDrive className="h-3.5 w-3.5 text-primary" /> {nodes.items.length} links found
              </span>
            </div>

            <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
              {nodes.items.map((item) => (
                <DownloadUnlockButton
                  key={item.id}
                  url={item.url}
                  label={item.label}
                  className="flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-white/[0.04] disabled:opacity-60 sm:px-4"
                >
                  <span
                    className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      QUALITY_STYLE[item.quality] || QUALITY_STYLE["480p"]
                    }`}
                  >
                    {item.quality || "FILE"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block line-clamp-2 text-[11px] font-medium leading-snug text-foreground/90 sm:text-xs">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-muted-foreground">
                      {item.provider}
                      {item.size ? ` · ${item.size}` : ""}
                    </span>
                  </span>
                  <Download className="h-4 w-4 shrink-0 text-primary" />
                </DownloadUnlockButton>
              ))}
            </div>

            <p className="inline-flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              Links open on the third-party host that stores the file. We only index what those hosts publish and
              never store media ourselves.
            </p>
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}