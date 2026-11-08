import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Info } from "lucide-react";
import { getPlexShelves } from "@/lib/plexClient";
import PlexRow from "@/components/plex/PlexRow";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PlexBrowse({ kind }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    getPlexShelves()
      .then((d) => setRows(d.rows || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const only = rows.filter((r) => (r.kind || "movie") === kind);
    const fallback = only.length ? only : rows;
    const seen = new Set();
    const out = [];
    for (const row of fallback) {
      const items = row.items.filter((i) => !seen.has(i.id) && i.type === kind);
      items.forEach((i) => seen.add(i.id));
      if (items.length) out.push({ ...row, items });
    }
    return out;
  }, [rows, kind]);

  const label = kind === "series" ? "Series" : "Movies";

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />
        <h1 className="mb-1 text-lg font-semibold tracking-tight sm:text-2xl">All {label}</h1>
        <p className="mb-5 text-[11px] text-muted-foreground sm:text-xs">
          Curated {label.toLowerCase()} shelves, refreshed from the source every time you open this page.
        </p>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading {label.toLowerCase()}…
          </div>
        ) : (
          <div className="space-y-7">
            {filtered.map((row) => (
              <PlexRow key={row.id} title={row.title} items={row.items} />
            ))}
          </div>
        )}

        <p className="mt-8 text-[11px] text-muted-foreground">
          Looking for something specific? <Link to="/plex" className="text-primary hover:underline">Search from the home page</Link>.
        </p>
      </div>
      <SiteFooter />
    </div>
  );
}