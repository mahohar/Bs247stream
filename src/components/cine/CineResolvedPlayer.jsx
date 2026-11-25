import { Download, ExternalLink, Loader2 } from "lucide-react";
import useCineSource from "@/components/cine/useCineSource";
import CineVideo from "@/components/cine/CineVideo";
import CineError from "@/components/cine/CineError";

import {useEffect} from 'react';
export default function CineResolvedPlayer({ path, fileIndex, serverIndex, title, onFailure }) {
  const { data, isLoading, error, refetch } = useCineSource({ action: "resolve", path, fileIndex, serverIndex });
  useEffect(()=>{ if(error) onFailure?.(); },[error,onFailure]);
  const link = "inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-xs font-semibold";
  return (
    <div className="mt-3 space-y-3">
      {isLoading && <p className="flex aspect-video items-center justify-center gap-2 rounded-xl bg-background text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /> Resolving the original file host…</p>}
      {error && <CineError error={error} onRetry={refetch} />}
      {data?.kind === "video" && <CineVideo onFailure={onFailure} memoryKey={`${path}:${fileIndex}`} key={data.url} source={data} title={title} />}
      {data?.kind === "external" && <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">{data.message} No unrelated playback provider is substituted.</p>}
      {data && <div className="flex flex-wrap gap-2">
        {data.download_url && <a href={data.download_url} target="_blank" rel="noopener noreferrer" className={`${link} bg-primary text-primary-foreground`}><Download className="h-4 w-4" /> Download original file</a>}
        <a href={data.source_url} target="_blank" rel="noopener noreferrer" className={link}><ExternalLink className="h-4 w-4" /> Open original host</a>
      </div>}
      {data?.kind === "video" && <p className="text-[11px] text-muted-foreground">{data.server} · Original file playback. MKV and some audio codecs may require downloading the file.</p>}
    </div>
  );
}