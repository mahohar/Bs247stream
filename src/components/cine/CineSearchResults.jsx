import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { cineSearch } from "@/lib/cineApi";
import CinePosterCard from "@/components/cine/CinePosterCard";

export default function CineSearchResults({ query, onSelect }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["cine-search", query],
    queryFn: () => cineSearch(query),
    staleTime: 120000,
    retry: false,
    enabled: !!query,
  });

  return (
    <section className="mt-6 space-y-4">
      <h2 className="text-sm font-semibold">Results for “{query}”</h2>
      {isLoading && (
        <p className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Searching MovieLinkBD…
        </p>
      )}
      {error && <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">{error.message}</p>}
      {data && !data.items.length && (
        <p className="py-12 text-center text-sm text-muted-foreground">No titles matched this search. Try another name.</p>
      )}
      {data?.items.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {data.items.map((item, index) => (
            <CinePosterCard key={`${item.title}-${index}`} item={item} onSelect={onSelect} />
          ))}
        </div>
      )}
    </section>
  );
}