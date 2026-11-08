import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getAdultHome, getHentaiHome, searchAdult } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexAdultGate from "@/components/plex/PlexAdultGate";
import PlexRow from "@/components/plex/PlexRow";
import PlexGrid from "@/components/plex/PlexGrid";
import PlexSearchInput from "@/components/plex/PlexSearchInput";
import SiteFooter from "@/components/SiteFooter";

export default function PlexMidnight() {
  const [rows, setRows] = useState([]);
  const [hcRows, setHcRows] = useState([]);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getAdultHome()
      .then((d) => alive && setRows(d.rows || []))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    getHentaiHome()
      .then((d) => alive && setHcRows(d.sections || []))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const q = text.trim();
    setQuery(q);
    if (!q) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const d = await searchAdult(q);
      setResults(d.items || []);
    } catch (err) {
      setError(err.message);
    }
    setSearching(false);
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <PlexAdultGate title="Midnight">
          <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">Midnight</h1>
          <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">Late-night shelves, 18+ only.</p>

          <PlexSearchInput
            className="mb-5"
            value={text}
            onChange={setText}
            onSubmit={submit}
            busy={searching}
            placeholder="Search Midnight…"
          />

          {error && (
            <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
              {error}
            </div>
          )}

          {query ? (
            <PlexGrid items={results} loading={searching} empty={`No results for “${query}”.`} />
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading shelves…
            </div>
          ) : (
            <div className="space-y-8">
              {rows.map((row) => (
                <PlexRow key={row.id} title={row.title} items={row.items} />
              ))}

              {hcRows.length > 0 && (
                <section className="space-y-5">
                  <h2 className="text-sm font-semibold sm:text-base">HentaiCity</h2>
                  {hcRows.slice(0, 3).map((row) => (
                    <PlexRow key={row.id} title={row.title} items={row.items} />
                  ))}
                </section>
              )}
            </div>
          )}
        </PlexAdultGate>
      </div>
      <SiteFooter />
    </div>
  );
}