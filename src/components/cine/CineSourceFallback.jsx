import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { cineTitle } from "@/lib/cineApi";
import CinePlayerPanel from "@/components/cine/CinePlayerPanel";

// Jab public API se stream na mile, original source (scraper) par switch ho jata hai.
export default function CineSourceFallback({ query, onClose }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["cine-fallback", query],
    queryFn: () => cineTitle({ q: query }),
    staleTime: 300000,
    retry: false,
    enabled: !!query,
  });

  if (isLoading) {
    return (
      <p className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Switching to the original source…
      </p>
    );
  }
  if (error || !data?.path) {
    return (
      <div className="neon-panel p-4 text-sm text-muted-foreground">
        Both sources are unavailable for this title right now.{" "}
        <button type="button" onClick={onClose} className="font-semibold text-primary">Go back</button>
      </div>
    );
  }
  return <CinePlayerPanel path={data.path} onClose={onClose} />;
}