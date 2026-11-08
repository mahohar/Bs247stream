import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, Info, Search } from "lucide-react";
import { getDramaDetail } from "@/lib/plexClient";
import { Image } from "@/components/ui/image";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PlexDramaDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    getDramaDetail(id)
      .then((d) => alive && setDetail(d))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <Link to="/plex/drama" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-3 w-3" /> Drama
        </Link>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading title…
          </div>
        ) : error ? (
          <p className="py-16 text-center text-sm text-destructive">{error}</p>
        ) : (
          <>
            <div className="mt-2 flex gap-4">
              {detail?.poster && (
                <Image
                  src={detail.poster}
                  alt={detail.title}
                  className="h-40 w-28 shrink-0 rounded-xl border border-white/10 object-cover sm:h-52 sm:w-36"
                />
              )}
              <div className="min-w-0">
                <h1 className="text-lg font-semibold leading-tight tracking-tight sm:text-2xl">{detail?.title}</h1>
                {detail?.original_title && (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{detail.original_title}</p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                  {detail?.year && <span>{detail.year}</span>}
                  <span className="rounded-full border border-white/10 px-2 py-0.5">
                    {detail?.type === "series" ? "Series" : "Movie"}
                  </span>
                  {detail?.category && <span className="rounded-full border border-white/10 px-2 py-0.5">{detail.category}</span>}
                  {detail?.views && <span>{detail.views} views</span>}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    to={`/plex?q=${encodeURIComponent(detail?.title || "")}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground"
                  >
                    <Search className="h-3.5 w-3.5" /> Find a playable copy
                  </Link>
                  <Link
                    to="/plex/downloads"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    Downloads
                  </Link>
                </div>
              </div>
            </div>

            {detail?.streams?.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {detail.streams.map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                  >
                    {s.quality}
                  </a>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-[11px] text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <p>
                {detail?.note ||
                  "This source shares titles and posters only — use the search button to open a playable copy from the streaming provider."}
              </p>
            </div>
          </>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}