import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { getHentaiVideo, getPlexContent } from "@/lib/plexClient";
import PlexUnlockGate from "@/components/plex/PlexUnlockGate";
import PlexPlayer from "@/components/plex/PlexPlayer";
import PlexAdultGate from "@/components/plex/PlexAdultGate";
import PlexHeader from "@/components/plex/PlexHeader";
import SiteFooter from "@/components/SiteFooter";

export default function PlexHentaiDetail() {
  const { folder, vid } = useParams();
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [token, setToken] = useState("");
  const [streams, setStreams] = useState([]);
  const [best, setBest] = useState("");
  const [contentLoading, setContentLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setToken("");
    getHentaiVideo(folder, vid)
      .then((d) => alive && setMeta(d))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [folder, vid]);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    setContentLoading(true);
    getPlexContent(token)
      .then((d) => {
        if (!alive) return;
        setStreams(d.streams || []);
        setBest(d.best || "");
      })
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setContentLoading(false));
    return () => {
      alive = false;
    };
  }, [token]);

  const title = `HentaiCity ${folder}/${vid}`;

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <PlexAdultGate title="HentaiCity">
          <Link to="/plex/hentaicity" className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-3 w-3" /> HentaiCity
          </Link>

          <h1 className="mb-4 mt-1 text-base font-semibold leading-tight tracking-tight sm:text-xl">{title}</h1>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading video…
            </div>
          ) : error && !meta ? (
            <p className="py-16 text-center text-sm text-destructive">{error}</p>
          ) : !token ? (
            <PlexUnlockGate target={`hc:${folder}/${vid}`} label={title} onUnlocked={setToken} />
          ) : (
            <PlexPlayer
              streams={streams}
              best={best}
              poster={meta?.poster}
              title={title}
              loading={contentLoading}
            />
          )}
        </PlexAdultGate>
      </div>
      <SiteFooter />
    </div>
  );
}