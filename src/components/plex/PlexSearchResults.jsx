import { useEffect, useState } from "react";
import { Loader2, Info } from "lucide-react";
import { searchPlex } from "@/lib/plexClient";
import PlexCard from "@/components/plex/PlexCard";

export default function PlexSearchResults({ query, tab }) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setItems([]);
    setPage(1);
    searchPlex(query, 1, tab)
      .then((d) => {
        if (cancelled) return;
        setItems(d.items || []);
        setHasMore(Boolean(d.hasMore));
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query, tab]);

  const loadMore = async () => {
    const next = page + 1;
    setLoading(true);
    try {
      const d = await searchPlex(query, next, tab);
      setItems((prev) => [...prev, ...(d.items || []).filter((n) => !prev.some((p) => p.id === n.id))]);
      setHasMore(Boolean(d.hasMore));
      setPage(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (error) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
      </div>
    );
  }

  if (loading && !items.length) {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Searching…
      </div>
    );
  }

  if (!items.length) {
    return <p className="py-16 text-sm text-muted-foreground">No results. Check the spelling and try again.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
        {items.map((item, index) => (
          <PlexCard key={`${item.provider || "mb"}-${item.id}-${index}`} item={item} />
        ))}
      </div>
      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loading}
          className="mx-auto flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-5 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Load more
        </button>
      )}
    </div>
  );
}