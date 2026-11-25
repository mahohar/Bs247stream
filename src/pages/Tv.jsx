import { useEffect, useRef, useState } from "react";
import { Loader2, Search, Tv as TvIcon, Copy, Check, AlertTriangle } from "lucide-react";
import { base44 } from "@/api/base44Client";
import Seo from "@/components/Seo";
import SiteFooter from "@/components/SiteFooter";
import TvPlayer from "@/components/tv/TvPlayer";
import ChannelCard from "@/components/tv/ChannelCard";
import TvSourcePicker from "@/components/tv/TvSourcePicker";
import TelegramTvBrowser from "@/components/tv/TelegramTvBrowser";
import { withRetry } from "@/lib/withRetry";

const PAGE_SIZE = 60;

export default function Tv() {
  const [source, setSource] = useState("recommended");
  const [group, setGroup] = useState("");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [data, setData] = useState(null);
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState(null);
  const [copied, setCopied] = useState(false);
  const playerAnchor = useRef(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query.trim()), 400);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let alive = true;
    if (source === "telegram") {
      setLoading(false);
      setFailed(false);
      setData(null);
      setChannels([]);
      return () => {
        alive = false;
      };
    }
    setLoading(true);
    setFailed(false);
    setChannels([]);
    withRetry(() =>
      base44.functions.invoke("tvChannels", { source, q: debounced, group, offset: 0, limit: PAGE_SIZE })
    )
      .then((res) => {
        if (!alive) return;
        const d = res.data || {};
        if (!Array.isArray(d.channels)) {
          setFailed(true);
          setData(null);
          return;
        }
        setData(d);
        setChannels(d.channels);
      })
      .catch(() => alive && setFailed(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [source, group, debounced]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await withRetry(() =>
        base44.functions.invoke("tvChannels", {
          source,
          q: debounced,
          group,
          offset: channels.length,
          limit: PAGE_SIZE,
        })
      );
      setChannels((prev) => [...prev, ...((res.data?.channels) || [])]);
    } catch {
      /* ignore */
    } finally {
      setLoadingMore(false);
    }
  };

  const openChannel = (channel) => {
    setSelected(channel);
    playerAnchor.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const copyPlaylist = async () => {
    if (!data?.playlistUrl) return;
    try {
      await navigator.clipboard.writeText(data.playlistUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title="Live TV — India & worldwide channels"
        description="Watch free live TV channels from India and around the world — news, movies, music, sports, kids and more, right in your browser."
        path="/tv"
      />
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        <header className="pt-8 sm:pt-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <TvIcon className="h-3 w-3 text-primary" /> Live TV
          </span>
          <h1 className="mt-4 font-heading text-[1.75rem] font-semibold leading-tight tracking-tight sm:text-4xl">
            India and world channels, <span className="neon-gradient-text">live</span>.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {source === "telegram"
              ? "Play videos from your connected Telegram channels right here — chunked streaming with seeking, resume and download."
              : data?.sourceTotal
              ? `${data.sourceTotal} channels from ${data.sourceLabel || "public sources"}. Choose a category and tap a channel to play.`
              : "News, movies, music, sports, kids and more — tap a channel to start watching."}
          </p>
        </header>

        <div ref={playerAnchor} className="mt-5 scroll-mt-24">
          {source !== "telegram" && selected && <TvPlayer key={selected.url} channel={selected} onClose={() => setSelected(null)} />}
        </div>

        <div className="mt-5 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search channels — news, sports, movies…"
              className="h-11 w-full rounded-full border border-white/10 bg-white/[0.04] pl-10 pr-4 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/50"
            />
          </div>

          <TvSourcePicker source={source} onChange={(key) => { setSource(key); setGroup(""); }} />

          {source !== "telegram" && !!data?.groups?.length && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              <button
                type="button"
                onClick={() => setGroup("")}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                  group === "" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-primary"
                }`}
              >
                All
              </button>
              {data.groups.map((g) => (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => setGroup(group === g.name.toLowerCase() ? "" : g.name.toLowerCase())}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                    group === g.name.toLowerCase()
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-primary"
                  }`}
                >
                  {g.name} <span className="text-muted-foreground/60">{g.count}</span>
                </button>
              ))}
            </div>
          )}

          {source === "recommended" && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Kids, family, learning, movies, sports, news, music, cooking and devotional picks. Only sources whose playlist and media responded to our server are shown; checks refresh every five minutes and do not guarantee playback in every location.
            </p>
          )}
          {!!data?.sourceWarnings?.length && !loading && <p role="status" className="text-xs text-muted-foreground">{data.sourceWarnings.join(" ")}</p>}

          <div className="flex flex-wrap items-center gap-2">
            {source !== "telegram" && (
            <button
              type="button"
              onClick={copyPlaylist}
              disabled={loading || !data?.playlistUrl}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-[11px] font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Playlist copied" : "Copy M3U for VLC"}
            </button>
            )}
            {source !== "telegram" && !!data?.total && (
              <span className="text-[11px] text-muted-foreground">
                Showing {channels.length} of {data.total}
              </span>
            )}
          </div>
        </div>

        {source === "telegram" ? (
          <TelegramTvBrowser query={debounced} />
        ) : loading ? (
          <div className="mt-10 flex justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : failed ? (
          <p className="mt-8 flex items-start gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            This channel list could not be loaded right now. Try another country, or refresh in a moment.
          </p>
        ) : channels.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center text-sm text-muted-foreground">
            No available channels matched. Try another category, source or country.
          </p>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {channels.map((c) => (
                <ChannelCard
                  key={`${c.url}-${c.name}`}
                  channel={c}
                  active={selected?.url === c.url}
                  onSelect={openChannel}
                />
              ))}
            </div>
            {data?.total > channels.length && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-foreground/85 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-60"
                >
                  {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Load more channels
                </button>
              </div>
            )}
          </>
        )}

        <p className="mt-8 text-[11px] leading-relaxed text-muted-foreground">
          Sources: free broadcaster/FAST channel picks, Free-TV/IPTV and iptv-org. Explicit adult listings are excluded;
          use the Kids category for children's channels, as other categories can contain mature programming.
          Public listings are not proof of redistribution rights. Regional restrictions and browser compatibility still apply.
        </p>
      </div>
      <SiteFooter />
    </div>
  );
}