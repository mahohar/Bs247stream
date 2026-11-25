import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Star, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import { cineTitle } from "@/lib/cineApi";
import CinePlayerPanel from "@/components/cine/CinePlayerPanel";
import CineApiPlayback from "@/components/cine/CineApiPlayback";
import CineSourceFallback from "@/components/cine/CineSourceFallback";
import CineError from "@/components/cine/CineError";

export default function CineApiPanel({ url, name, onClose }) {
  const [fallback, setFallback] = useState(false);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["cine-title", url, name],
    queryFn: () => cineTitle({ url, q: name }),
    staleTime: 300000,
    retry: false,
  });

  const details = data?.details;

  if (data?.mode === "scraper") return <CinePlayerPanel path={data.path} onClose={onClose} />;
  if (fallback) return <CineSourceFallback query={details?.title || name} onClose={onClose} />;
  const meta = [
    details?.year,
    details?.quality,
    details?.rating && `★ ${details.rating}`,
    details?.runtime,
    ...(details?.genres || []),
  ].filter(Boolean);

  return (
    <section className="neon-panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 gap-3">
          {details?.poster && (
            <Image src={details.poster} alt={details?.title || name} className="h-28 w-20 shrink-0 rounded-lg object-cover" />
          )}
          <div className="min-w-0">
            <h1 className="text-base font-semibold sm:text-xl">{details?.title || name || "Loading title…"}</h1>
            {meta.length > 0 && <p className="mt-1 text-[11px] text-muted-foreground">{meta.join(" · ")}</p>}
            {details?.languages?.length > 0 && (
              <p className="mt-1 text-[11px] text-muted-foreground">Audio: {details.languages.join(", ")}</p>
            )}
            {details?.verdict?.score && (
              <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground">
                <Star className="h-3 w-3 text-amber-400" />
                {details.verdict.score}{details.verdict.label ? ` · ${details.verdict.label}` : ""}
              </p>
            )}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close title" className="rounded-lg bg-secondary p-2">
          <X className="h-4 w-4" />
        </button>
      </div>

      {isLoading && (
        <p className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></p>
      )}
      {error && <CineError error={error} onRetry={refetch} className="m-4" />}

      {details && (
        <>
          {details.overview && (
            <p className="px-4 pb-3 text-xs leading-relaxed text-muted-foreground">{details.overview}</p>
          )}
          {details.cast?.length > 0 && (
            <div className="flex gap-3 overflow-x-auto px-4 pb-4 [scrollbar-width:thin]">
              {details.cast.map((person, index) => (
                <div key={`${person.name}-${index}`} className="w-[72px] shrink-0 text-center">
                  {person.image ? (
                    <Image src={person.image} alt={person.name} className="h-[72px] w-[72px] rounded-full object-cover" />
                  ) : (
                    <div className="h-[72px] w-[72px] rounded-full bg-secondary" />
                  )}
                  <p className="mt-1 line-clamp-2 text-[10px] text-muted-foreground">{person.name}</p>
                </div>
              ))}
            </div>
          )}
          <div className="px-4 pb-4">
            <CineApiPlayback url={data.url || url} title={details.title} seasons={data.seasons || []} onUnavailable={() => setFallback(true)} />
          </div>
        </>
      )}
    </section>
  );
}