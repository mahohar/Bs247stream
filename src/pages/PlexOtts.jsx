import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { getProviders } from "@/lib/tmdbClient";
import PlexHeader from "@/components/plex/PlexHeader";
import OttTile from "@/components/plex/OttTile";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function PlexOtts() {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [text, setText] = useState("");

  useEffect(() => {
    getProviders()
      .then((data) => setProviders(data.providers || []))
      .catch((e) => setError(e.message || "Could not load OTT platforms."))
      .finally(() => setLoading(false));
  }, []);

  const term = text.trim().toLowerCase();
  const list = term ? providers.filter((p) => p.name.toLowerCase().includes(term)) : providers;

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />
        <Seo
          title="Bs247 OTT Platforms — Movies & Series by App"
          description="Browse the OTT platforms available on Bs247 — Netflix, Prime Video, JioHotstar, Zee5, SonyLIV and more. Pick a platform and see every movie and series it has."
          path="/plex/otts"
        />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">OTT platforms</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          Pick a platform to see every movie and series available on it.
        </p>

        <div className="relative mb-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search platforms…"
            className="w-full rounded-full border border-white/10 bg-white/[0.03] py-2.5 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading platforms…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-5 text-center text-sm text-destructive">
            {error}
          </div>
        ) : !list.length ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-14 text-center text-sm text-muted-foreground">
            No platform found with that name.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {list.map((p) => (
              <OttTile key={p.id} provider={p} />
            ))}
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}