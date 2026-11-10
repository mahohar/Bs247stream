import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { discoverMedia, getProviders, img } from "@/lib/tmdbClient";
import { toCards } from "@/lib/nxClient";
import { Image } from "@/components/ui/image";
import PlexHeader from "@/components/plex/PlexHeader";
import PlexGrid from "@/components/plex/PlexGrid";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

const TABS = [
  { id: "movie", label: "Movies" },
  { id: "tv", label: "Series" },
];

export default function PlexOtt() {
  const { id } = useParams();
  const [provider, setProvider] = useState(null);
  const [type, setType] = useState("movie");
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getProviders()
      .then((data) => {
        const found = (data.providers || []).find((p) => String(p.id) === String(id));
        setProvider(found || null);
      })
      .catch(() => {});
  }, [id]);

  const load = useCallback(
    async (nextPage, reset) => {
      reset ? setLoading(true) : setLoadingMore(true);
      setError("");
      try {
        const data = await discoverMedia({ type, page: nextPage, provider: id, sort: "popularity.desc" });
        const cards = toCards(data.results);
        setItems((prev) =>
          reset
            ? cards
            : [...prev, ...cards.filter((c) => !prev.some((p) => p.id === c.id && p.type === c.type))]
        );
        setHasMore(cards.length > 0 && nextPage < 10);
        setPage(nextPage);
      } catch (e) {
        setError(e.message || "Could not load this platform.");
      }
      setLoading(false);
      setLoadingMore(false);
    },
    [id, type]
  );

  useEffect(() => {
    load(1, true);
  }, [load]);

  const name = provider?.name || "OTT";
  const label = type === "tv" ? "Series" : "Movies";

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />
        <Seo
          title={`Bs247 ${name} — ${label} Online`}
          description={`All ${label.toLowerCase()} available on ${name}, streaming on Bs247 with a built-in player and download links.`}
          path={`/plex/ott/${id}`}
        />

        <Link
          to="/plex/otts"
          className="mb-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-primary sm:text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All OTT platforms
        </Link>

        <div className="mb-4 flex items-center gap-3">
          {provider?.logo_path ? (
            <Image
              src={img(provider.logo_path, "w185")}
              alt={name}
              className="h-12 w-12 rounded-xl object-cover"
            />
          ) : null}
          <div>
            <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">{name}</h1>
            <p className="text-[11px] text-muted-foreground sm:text-xs">
              {label} available on {name}
            </p>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setType(t.id)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                type === t.id
                  ? "bg-primary/15 text-primary"
                  : "bg-white/[0.04] text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <PlexGrid
          items={items}
          loading={loading}
          loadingMore={loadingMore}
          error={error}
          hasMore={hasMore}
          onMore={() => load(page + 1, false)}
          empty={`No ${label.toLowerCase()} found for ${name}.`}
        />
      </div>
      <SiteFooter />
    </div>
  );
}