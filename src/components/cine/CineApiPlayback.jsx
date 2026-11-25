import {recall, remember} from '@/lib/playbackMemory';
import { useEffect, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, Loader2, Play } from "lucide-react";
import { cineStreams } from "@/lib/cineApi";
import WatchGate from "@/components/watch/WatchGate";
import CineVideo from "@/components/cine/CineVideo";
import CineError from "@/components/cine/CineError";

const formatOf = (link) => (/\.m3u8(\?|$)/i.test(link) ? "hls" : "native");

export default function CineApiPlayback({ url, title, seasons = [], onUnavailable }) {
  const saved = recall('episode:'+url);
  const [seasonIdx, setSeasonIdx] = useState(() => seasons[saved?.index] ? saved.index : 0);
  const [episode, setEpisode] = useState(() => seasons[seasonIdx]?.episodes?.find(ep => (ep.id || ep.num) === saved?.ep)?.id || seasons[seasonIdx]?.episodes?.[0]?.id || seasons[seasonIdx]?.episodes?.[0]?.num || '');
  const attempted = useRef(new Set());
  useEffect(()=>{if(episode) remember('episode:'+url,{index:seasonIdx,ep:episode}); attempted.current.clear();},[url,seasonIdx,episode]);
  const [playing, setPlaying] = useState(null);
  const season = seasons[seasonIdx];

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["cine-streams", url, episode],
    queryFn: () => cineStreams({ url, ep: episode }),
    staleTime: 300000,
    retry: false,
  });

  const streams = data?.streams || [];
  const downloads = data?.downloads || [];
  const pickEpisode = (id) => { setEpisode(id); setPlaying(null); };

  // Series: pehla episode khud chun lete hain, warna streams khaali aate hain
  useEffect(() => {
    if (!seasons.length || episode) return;
    const first = seasons[0]?.episodes?.[0];
    if (first) setEpisode(first.id || first.num);
  }, [seasons, episode]);

  // Public API se kuch na mile to original source par automatic switch
  const empty = !isLoading && !streams.length && !downloads.length;
  useEffect(() => {
    if (empty && onUnavailable) onUnavailable();
  }, [empty, onUnavailable]);

  const epList=season?.episodes || [];
  const nextEp=epList[epList.findIndex(ep=>(ep.id||ep.num)===episode)+1];
  const failStream=()=>{ if(!playing || attempted.current.has(playing.link)) return; attempted.current.add(playing.link); const next=streams.find(s=>!attempted.current.has(s.link)); if(next) setPlaying(next); else if(!seasons.length) onUnavailable?.(); };
  const chooseSeason = (index) => {
    const next = seasons[index];
    const first = next?.episodes?.[0];
    setSeasonIdx(index);
    setEpisode(first ? first.id || first.num : "");
    setPlaying(null);
  };

  return (
    <div className="space-y-3">
      {seasons.length > 0 && (
        <div className="space-y-2 rounded-xl border border-border p-3">
          {seasons.length > 1 && (
            <select
              value={seasonIdx}
              onChange={(event) => chooseSeason(Number(event.target.value))}
              className="w-full rounded-lg border border-input bg-card px-3 py-2 text-base text-foreground sm:w-auto"
            >
              {seasons.map((item, index) => (
                <option key={`${item.season}-${index}`} value={index}>{item.name}</option>
              ))}
            </select>
          )}
          <div className="flex flex-wrap gap-1.5">
            {nextEp && <button type="button" className="text-xs font-semibold text-primary" onClick={()=>pickEpisode(nextEp.id||nextEp.num)}>Next episode</button>}
            {season?.episodes.map((ep) => {
              const id = ep.id || ep.num;
              const on = episode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => pickEpisode(id)}
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    on ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {ep.num || ep.title}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isLoading && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Extracting direct streams…
        </p>
      )}
      {error && <CineError error={error} onRetry={refetch} />}

      {playing && (
        <WatchGate label={`Watch ${title}`}>
          <CineVideo memoryKey={`${url}:${seasonIdx}:${episode}`} onFailure={failStream} key={playing.link} source={{ url: playing.link, format: formatOf(playing.link) }} title={title} />
        </WatchGate>
      )}

      {streams.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {streams.map((stream, index) => {
            const on = playing?.link === stream.link;
            return (
              <button
                key={`${stream.link}-${index}`}
                type="button"
                onClick={() => {attempted.current.clear(); setPlaying(stream);}}
                className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                  on ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
                }`}
              >
                <span className="block truncate text-xs font-semibold text-foreground">{stream.quality || "Auto"}</span>
                <span className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-muted-foreground">
                  <Play className="h-2.5 w-2.5" /> {stream.server}{stream.language ? ` · ${stream.language}` : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {downloads.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Downloads</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {downloads.map((item, index) => (
              <a
                key={`${item.link}-${index}`}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[11px] font-semibold text-muted-foreground hover:text-primary"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.server}{item.quality ? ` · ${item.quality}` : ""}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {!isLoading && !error && !streams.length && !downloads.length && (
        <p className="rounded-lg border border-border p-3 text-xs text-muted-foreground">
          No direct stream was published for this title. Open it on the original source.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Open on MovieLinkBD
        </a>
        {onUnavailable && streams.length > 0 && (
          <button
            type="button"
            onClick={onUnavailable}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary"
          >
            <Download className="h-3.5 w-3.5" /> Use original hosts instead
          </button>
        )}
      </div>
    </div>
  );
}