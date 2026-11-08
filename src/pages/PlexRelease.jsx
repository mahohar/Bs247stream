import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2, Info } from "lucide-react";
import { getPlexContent } from "@/lib/plexClient";
import PlexUnlockGate from "@/components/plex/PlexUnlockGate";
import ReleaseList from "@/components/plex/ReleaseList";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PlexRelease() {
  const [params] = useSearchParams();
  const path = params.get("path") || "";
  const title = params.get("title") || "4K release";

  const [token, setToken] = useState("");
  const [releases, setReleases] = useState([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;
    let alive = true;
    setLoading(true);
    setError("");
    getPlexContent(token)
      .then((d) => {
        if (!alive) return;
        setReleases(d.releases || []);
        setNote(d.note || "");
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <Link to="/plex/4k" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-3 w-3" /> 4K Hub
        </Link>
        <h1 className="mt-1 text-lg font-semibold leading-tight tracking-tight sm:text-2xl">{title}</h1>
        <p className="mb-5 mt-1 text-[11px] text-muted-foreground sm:text-xs">
          Unlock once to resolve every direct download and stream mirror for this release.
        </p>

        {!path ? (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-5 text-sm text-amber-200">
            Release not specified. Open a title from the 4K Hub.
          </p>
        ) : !token ? (
          <PlexUnlockGate target={`fk:${path}`} label={title} onUnlocked={setToken} />
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Collecting links… this can take a minute.
          </div>
        ) : (
          <div className="space-y-4">
            {error && <p className="text-sm text-destructive">{error}</p>}
            <ReleaseList releases={releases} />
            {note && (
              <p className="inline-flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 text-[11px] text-muted-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /> {note}
              </p>
            )}
          </div>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}