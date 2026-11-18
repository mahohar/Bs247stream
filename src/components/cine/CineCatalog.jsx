import { Loader2 } from "lucide-react";
import CineResultCard from "@/components/cine/CineResultCard";
import useCineSource from "@/components/cine/useCineSource";

export default function CineCatalog({ query, category, page, onPage, onSelect }) {
  const { data, isLoading, error } = useCineSource({ action: "catalog", query, category, page });
  return (
    <section className="mt-6 space-y-4">
      <h2 className="text-sm font-semibold">{query ? `Results for “${query}”` : "Original source catalog"}</h2>
      {isLoading && <p className="flex items-center justify-center gap-2 py-14 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Loading MovieLinkBD…</p>}
      {error && <p role="alert" className="rounded-xl border border-destructive/30 p-4 text-sm text-destructive">{error.response?.data?.error || error.message}</p>}
      {data && !data.items.length && <p className="py-12 text-center text-sm text-muted-foreground">No source files matched this search. Try another title.</p>}
      {data?.items.length > 0 && <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">{data.items.map(item => <CineResultCard key={item.path} item={item} onSelect={onSelect} />)}</div>}
      {data && (page > 1 || data.has_more) && <div className="flex items-center justify-center gap-4">
        <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)} className="rounded-xl border border-border px-4 py-2 text-xs disabled:opacity-40">Previous</button>
        <span className="text-xs text-muted-foreground">Page {page}</span>
        <button type="button" disabled={!data.has_more} onClick={() => onPage(page + 1)} className="rounded-xl border border-border px-4 py-2 text-xs disabled:opacity-40">Next</button>
      </div>}
    </section>
  );
}