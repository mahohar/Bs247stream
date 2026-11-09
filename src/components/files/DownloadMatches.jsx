import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Loader2 } from "lucide-react";
import { searchMedia } from "@/lib/tmdbClient";
import { downloadPath } from "@/lib/nxClient";
import { Image } from "@/components/ui/image";

// Files search ke saath Plex-wala download system — matching titles ke download page.
export default function DownloadMatches({ query }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = (query || "").trim();
    if (!q) { setItems([]); return; }
    let alive = true;
    setLoading(true);
    searchMedia(q, 1)
      .then((d) => { if (alive) setItems((d.results || []).slice(0, 6)); })
      .catch(() => { if (alive) setItems([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [query]);

  if (loading) {
    return (
      <div className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Finding download links for this title…
      </div>
    );
  }
  if (!items.length) return null;

  return (
    <section className="mb-6">
      <div className="mb-2.5 flex flex-wrap items-baseline gap-x-2">
        <h2 className="text-sm font-semibold">Download links</h2>
        <span className="text-[11px] text-muted-foreground">
          Same download system as Plex — pick a title to open every quality
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {items.map((it) => {
          const type = it.media_type === "tv" ? "tv" : "movie";
          return (
            <Link
              key={`${type}-${it.id}`}
              to={downloadPath(type, it.id, 1, 1)}
              className="neon-card group flex items-center gap-2.5 p-2"
            >
              <Image
                src={it.poster_path ? `https://image.tmdb.org/t/p/w200${it.poster_path}` : ""}
                alt={it.title}
                className="h-16 w-11 shrink-0 rounded-md object-cover"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-foreground/90">{it.title}</span>
                <span className="mt-0.5 block text-[10px] text-muted-foreground">
                  {type === "tv" ? "Series" : "Movie"}
                  {it.release_date ? ` · ${String(it.release_date).slice(0, 4)}` : ""}
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-primary">
                  <Download className="h-3 w-3" /> Download links
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}