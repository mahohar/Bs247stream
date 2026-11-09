import { useEffect, useState } from "react";
import { Download, Loader2, PlayCircle } from "lucide-react";
import { getHubServers, langsFromName } from "@/lib/hubStream";
import DownloadUnlockButton from "@/components/unlock/DownloadUnlockButton";

export default function HubStreamServers({ type, id, season, episode, activeId, onPlay }) {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    setServers([]);
    getHubServers({ type, id, season, episode })
      .then((list) => { if (alive) setServers(list); })
      .catch(() => { if (alive) setError("HubStream servers are not available right now."); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [type, id, season, episode]);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-[11px] text-slate-500">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking HubStream servers…
      </div>
    );
  }
  if (error || servers.length === 0) return null;

  return (
    <section className="space-y-2">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h2 className="text-base font-semibold">HubStream servers</h2>
        <span className="text-[11px] text-slate-500">Direct streams for this title · {servers.length}</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {servers.map((s) => {
          const on = s.id === activeId;
          return (
            <div
              key={s.id}
              className={`rounded-xl border px-3.5 py-2.5 transition-colors ${
                on ? "border-sky-500/70 bg-sky-500/15" : "border-slate-800 bg-slate-900/50 hover:border-slate-600"
              }`}
            >
              <button onClick={() => onPlay(s)} className="block w-full text-left">
                <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                  HubStream · {s.size || "stream"}
                </span>
                <span className={`mt-0.5 flex items-center gap-1 text-sm font-semibold ${on ? "text-sky-300" : "text-slate-200"}`}>
                  <PlayCircle className="h-3.5 w-3.5" /> {s.quality}
                </span>
              </button>
              {langsFromName(s.name).length > 1 && (
                <p className="mt-0.5 truncate text-[9px] font-semibold text-emerald-300/80">
                  {langsFromName(s.name).join(" · ")}
                </p>
              )}
              {s.download && (
                <DownloadUnlockButton
                  url={s.download}
                  label={s.name || `${s.quality} download`}
                  className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-primary disabled:opacity-60"
                >
                  <Download className="h-3 w-3" /> Download
                </DownloadUnlockButton>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-[10px] leading-relaxed text-slate-500">
        Each quality is its own server. Use the Audio buttons under the player to switch language.
        Downloads open after the unlock steps.
      </p>
    </section>
  );
}