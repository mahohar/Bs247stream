import { useEffect, useMemo, useState } from "react";
import { Loader2, Radio, Tv } from "lucide-react";
import { getIptvChannels } from "@/lib/plexClient";
import PlexHeader from "@/components/plex/PlexHeader";
import HlsVideo from "@/components/plex/HlsVideo";
import SiteFooter from "@/components/SiteFooter";

const SOURCES = [
  { id: 0, label: "World" },
  { id: 1, label: "Bangladesh" },
  { id: 2, label: "India" },
];

export default function PlexLive() {
  const [source, setSource] = useState(1);
  const [channels, setChannels] = useState([]);
  const [group, setGroup] = useState("");
  const [text, setText] = useState("");
  const [shown, setShown] = useState(90);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setActive(null);
    getIptvChannels(source)
      .then((d) => alive && setChannels(d.items || []))
      .catch((e) => alive && setError(e.message || "Channels could not load."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [source]);

  const groups = useMemo(() => {
    const counts = {};
    channels.forEach((c) => {
      if (c.group) counts[c.group] = (counts[c.group] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 16);
  }, [channels]);

  const list = useMemo(() => {
    const q = text.trim().toLowerCase();
    return channels.filter(
      (c) => (!group || c.group === group) && (!q || `${c.name} ${c.group || ""}`.toLowerCase().includes(q))
    );
  }, [channels, group, text]);

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <PlexHeader />

        <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">Live TV</h1>
        <p className="mb-4 text-[11px] text-muted-foreground sm:text-xs">
          Free live channels — tap one to start streaming.
        </p>

        <div className="relative mb-3">
          <Tv className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setShown(90);
            }}
            placeholder="Search channels…"
            className="w-full rounded-2xl border border-white/10 bg-white/[0.03] py-3 pl-11 pr-4 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
          />
        </div>

        <div className="mb-2 flex flex-wrap gap-1.5">
          {SOURCES.map((s) => (
            <button
              key={s.id}
              onClick={() => setSource(s.id)}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                source === s.id
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-white/10 bg-white/[0.03] text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {groups.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            <button
              onClick={() => {
                setGroup("");
                setShown(90);
              }}
              className={`rounded-full border px-2.5 py-1 text-[10px] transition-colors ${
                !group ? "border-primary/40 text-primary" : "border-white/10 text-muted-foreground hover:text-foreground"
              }`}
            >
              All
            </button>
            {groups.map(([name, count]) => (
              <button
                key={name}
                onClick={() => {
                  setGroup(name);
                  setShown(90);
                }}
                className={`rounded-full border px-2.5 py-1 text-[10px] transition-colors ${
                  group === name ? "border-primary/40 text-primary" : "border-white/10 text-muted-foreground hover:text-foreground"
                }`}
              >
                {name} <span className="opacity-60">{count}</span>
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-xs text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Loading channels…
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {list.slice(0, shown).map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActive(c)}
                  className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 text-left transition-colors hover:border-primary/40"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/[0.05]">
                    {c.logo ? (
                      <img src={c.logo} alt="" loading="lazy" className="h-full w-full object-contain" />
                    ) : (
                      <Radio className="h-4 w-4 text-muted-foreground" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">{c.name}</span>
                    <span className="block truncate text-[10px] text-muted-foreground">
                      <span className="mr-1 rounded bg-red-500/20 px-1 text-[9px] font-bold text-red-300">LIVE</span>
                      {c.group}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            {!list.length && (
              <p className="py-14 text-center text-sm text-muted-foreground">No channels. Try another source.</p>
            )}

            {list.length > shown && (
              <div className="mt-5 flex justify-center">
                <button
                  onClick={() => setShown((n) => n + 90)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-muted-foreground hover:border-primary/40 hover:text-primary"
                >
                  Show more
                </button>
              </div>
            )}
          </>
        )}

        {active && (
          <section className="mt-6 space-y-2" id="player">
            <div className="flex items-center justify-between gap-3">
              <h2 className="truncate text-sm font-semibold">
                {active.name} <span className="text-[11px] font-normal text-muted-foreground">· {active.group || "Live"}</span>
              </h2>
              <button onClick={() => setActive(null)} className="text-[11px] text-muted-foreground hover:text-foreground">
                Close
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
              <HlsVideo key={active.url} src={active.url} poster={active.logo} />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Live channels depend on the broadcaster. If one is offline, pick another from the list.
            </p>
          </section>
        )}
      </div>
      <SiteFooter />
    </div>
  );
}