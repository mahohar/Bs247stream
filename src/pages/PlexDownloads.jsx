import { useState } from "react";
import { Loader2, Link2, ExternalLink, Search } from "lucide-react";
import { resolveLinks, searchDownloads } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexGrid from "@/components/plex/PlexGrid";
import SiteFooter from "@/components/SiteFooter";

export default function PlexDownloads() {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [groups, setGroups] = useState([]);
  const [searching, setSearching] = useState(false);

  const [link, setLink] = useState("");
  const [links, setLinks] = useState([]);
  const [resolving, setResolving] = useState(false);
  const [linkError, setLinkError] = useState("");

  const run = async (e) => {
    e.preventDefault();
    const q = text.trim();
    setQuery(q);
    if (!q) {
      setGroups([]);
      return;
    }
    setSearching(true);
    try {
      const d = await searchDownloads(q);
      setGroups(d.groups || []);
    } catch (err) {
      setGroups([]);
    }
    setSearching(false);
  };

  const extract = async (e) => {
    e.preventDefault();
    const url = link.trim();
    if (!/^https?:\/\//i.test(url)) {
      setLinkError("Paste a full link starting with http");
      return;
    }
    setResolving(true);
    setLinkError("");
    setLinks([]);
    try {
      const d = await resolveLinks(url);
      setLinks(d.links || []);
      if (!d.links?.length) setLinkError("No direct links found for this page.");
    } catch (err) {
      setLinkError(err.message);
    }
    setResolving(false);
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">Downloads</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          Find a title to get every direct link, or paste any page or file link to extract downloadable media.
        </p>

        <form onSubmit={run} className="relative mb-6">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search a movie, series or anime…"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] py-3 pl-11 pr-24 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            {searching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Search
          </button>
        </form>

        {query && (
          <div className="space-y-7">
            {searching && (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Searching all sources…
              </div>
            )}
            {!searching && !groups.length && (
              <p className="py-10 text-center text-sm text-muted-foreground">No results. Try different words.</p>
            )}
            {groups.map((group) => (
              <section key={group.id}>
                <h2 className="mb-2.5 text-sm font-semibold sm:text-base">{group.title}</h2>
                <PlexGrid items={group.items} />
              </section>
            ))}
          </div>
        )}

        <section className="mt-10">
          <h2 className="text-sm font-semibold sm:text-base">Paste a link</h2>
          <p className="mb-3 text-[11px] text-muted-foreground">
            HubCloud, pixeldrain or any page with a video — links get resolved to direct CDN.
          </p>
          <form onSubmit={extract} className="neon-card space-y-3 p-4">
            <div className="relative">
              <Link2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://hubcloud… / pixeldrain… / any page with a video"
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
              />
            </div>
            <button
              type="submit"
              disabled={resolving}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
            >
              {resolving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Extract links
            </button>

            {linkError && <p className="text-xs text-amber-300">{linkError}</p>}

            {links.length > 0 && (
              <div className="space-y-2 pt-1">
                {links.map((l) => (
                  <a
                    key={l.url}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[11px] hover:border-primary/40"
                  >
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block font-semibold text-foreground">{l.label}</span>
                      <span className="block truncate text-muted-foreground">{l.url}</span>
                    </span>
                  </a>
                ))}
              </div>
            )}
          </form>
        </section>
      </div>
      <SiteFooter />
    </div>
  );
}