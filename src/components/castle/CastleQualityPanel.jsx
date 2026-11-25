import { useEffect, useState } from "react";
import { Download, Loader2, Server } from "lucide-react";
import { getDownloadNodes } from "@/lib/nxClient";
import { getCineDownloads } from "@/lib/downloadSources";
import DownloadUnlockButton from "@/components/unlock/DownloadUnlockButton";
import { QUALITY_STYLE } from "@/lib/castleClient";

const ORDER = ["4K", "1080p", "720p", "480p"];

export default function CastleQualityPanel({ type, id, season, episode, title }) {
  const [nodes, setNodes] = useState({ providers: [], items: [], counts: {} });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    getDownloadNodes({ type, id, season, episode })
      .then((d) => alive && setNodes(d))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [type, id, season, episode]);

  // Nodes khali hon to backup index se links
  useEffect(() => {
    if (loading || nodes.items.length || !title) return;
    let alive = true;
    getCineDownloads({ title, season, episode, type })
      .then((d) => {
        if (alive && d.items.length) setNodes(d);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [loading, nodes.items.length, title, type, season, episode]);

  const items = [...nodes.items].sort(
    (a, b) => (ORDER.indexOf(a.quality) + 1 || 9) - (ORDER.indexOf(b.quality) + 1 || 9)
  );

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold">
          <Download className="h-4 w-4 text-accent" /> Qualities &amp; downloads
        </h2>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Server className="h-3.5 w-3.5 text-primary" /> {nodes.counts.providers || nodes.providers.length} sources
        </span>
      </div>

      {loading ? (
        <p className="mt-3 inline-flex items-center gap-2 text-[11px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking every source for this title…
        </p>
      ) : items.length === 0 ? (
        <p className="mt-3 text-[11px] text-muted-foreground">No download links published for this title yet.</p>
      ) : (
        <div className="mt-3 divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.06]">
          {items.map((item) => (
            <DownloadUnlockButton
              key={item.id}
              url={item.url}
              label={item.label}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/[0.04] disabled:opacity-60"
            >
              <span
                className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  QUALITY_STYLE[item.quality] || QUALITY_STYLE["480p"]
                }`}
              >
                {item.quality || "FILE"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block line-clamp-1 text-[11px] font-medium text-foreground/90">{item.provider}</span>
                <span className="text-[10px] text-muted-foreground">{item.size || "Size unknown"}</span>
              </span>
              <Download className="h-4 w-4 shrink-0 text-accent" />
            </DownloadUnlockButton>
          ))}
        </div>
      )}
    </section>
  );
}