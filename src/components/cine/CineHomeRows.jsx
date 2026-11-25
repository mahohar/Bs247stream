import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { cineHome } from "@/lib/cineApi";
import CinePosterCard from "@/components/cine/CinePosterCard";
import CineError from "@/components/cine/CineError";
import { Image } from "@/components/ui/image";

export default function CineHomeRows({ onSelect }) {
  const [ott, setOtt] = useState("");
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["cine-home", ott],
    queryFn: () => cineHome(ott),
    staleTime: 600000,
    retry: false,
  });

  if (isLoading) {
    return (
      <p className="mt-6 flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading the MovieLinkBD catalog…
      </p>
    );
  }
  if (error) {
    return <CineError error={error} onRetry={refetch} className="mt-6" />;
  }
  if (!data?.sections?.length) {
    return <p className="mt-6 py-14 text-center text-sm text-muted-foreground">The original catalog is not responding right now. Try a search instead.</p>;
  }

  return (
    <div className="mt-6 space-y-7">
      {data.ott?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.ott.map((platform) => {
            const on = ott === platform.slug;
            return (
              <button
                key={platform.slug}
                type="button"
                onClick={() => setOtt(on ? "" : platform.slug)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  on ? "border-primary bg-primary/15 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {platform.logo && <Image src={platform.logo} alt="" className="h-4 w-4 rounded" />}
                {platform.name || platform.slug}
              </button>
            );
          })}
        </div>
      )}

      {data.sections.map((section) => (
        <section key={section.id}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-semibold sm:text-base">{section.title}</h2>
            <span className="text-[11px] text-muted-foreground">{section.items.length}</span>
          </div>
          <div className="mt-2 flex gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]">
            {section.items.map((item, index) => (
              <div key={`${section.id}-${index}`} className="w-[118px] shrink-0 sm:w-[136px]">
                <CinePosterCard item={item} onSelect={onSelect} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}