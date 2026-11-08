import { useEffect, useState } from "react";
import { Loader2, Info, Search, Download, ExternalLink } from "lucide-react";
import { getDownloadsHome, searchDownloads, getPlexContent } from "@/lib/plexClient";
import DownloadCard from "@/components/plex/DownloadCard";
import PlexUnlockGate from "@/components/plex/PlexUnlockGate";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function PlexDownloads() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [searching, setSearching] = useState(false);

  const [active, setActive] = useState(null);
  const [tokens, setTokens] = useState({});
  const [releases, setReleases] = useState([]);
  const [contentLoading, setContentLoading] = useState(false);

  useEffect(() => {
    getDownloadsHome()
      .then((d) => setItems(d.items || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const search = async (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) {
      setSearching(true);
      const d = await getDownloadsHome().catch(() => ({ items: [] }));
      setItems(d.items || []);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const d = await searchDownloads(q);
      setItems(d.items || []);
    } catch (err) {
      setError(err.message);
    }
    setSearching(false);
  };

  const token = active ? tokens[active.id] : "";

  useEffect(() => {
    if (!token) {
      setReleases([]);
      return;
    }
    let cancelled = false;
    setContentLoading(true);
    getPlexContent(token)
      .then((d) => !cancelled && setReleases(d.releases || []))
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setContentLoading(false));
    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">4K Downloads</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          Remux / BluRay releases with direct download mirrors. Unlock once, then grab the links.
        </p>

        <form onSubmit={search} className="relative mb-5">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search releases…"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] py-3 pl-11 pr-24 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Search
          </button>
        </form>

        {error && (
          <div className="mb-5 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading releases…
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {items.map((item) => (
              <DownloadCard
                key={item.id}
                item={item}
                unlocked={Boolean(tokens[item.id])}
                onOpen={() => setActive(item)}
              />
            ))}
          </div>
        )}

        {!loading && !items.length && (
          <p className="py-14 text-center text-sm text-muted-foreground">No releases found. Try another search.</p>
        )}
      </div>

      <Dialog open={Boolean(active)} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto border-white/10 bg-card">
          <DialogHeader>
            <DialogTitle className="pr-6 text-sm leading-snug">{active?.title}</DialogTitle>
          </DialogHeader>

          {active && !token && (
            <PlexUnlockGate
              target={`fk:${active.id}`}
              label={active.title}
              onUnlocked={(t) => setTokens((prev) => ({ ...prev, [active.id]: t }))}
            />
          )}

          {contentLoading && (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Collecting download links… this can take a minute.
            </div>
          )}

          {!contentLoading && releases.length > 0 && (
            <div className="space-y-3">
              {releases.map((release, i) => (
                <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                    <Download className="h-3 w-3" /> {release.quality || "Release"}
                  </p>
                  <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-muted-foreground">{release.title}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {release.mirrors.map((m) => (
                      <a
                        key={m.url}
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-foreground hover:border-primary/40 hover:text-primary"
                      >
                        <ExternalLink className="h-3 w-3" /> {m.label}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {!contentLoading && token && !releases.length && (
            <p className="py-8 text-center text-sm text-muted-foreground">No links available for this release right now.</p>
          )}
        </DialogContent>
      </Dialog>

      <SiteFooter />
    </div>
  );
}