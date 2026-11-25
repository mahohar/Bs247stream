import { useState } from "react";
import { Loader2 } from "lucide-react";
import useCineSource from "@/components/cine/useCineSource";
import CineResolvedPlayer from "@/components/cine/CineResolvedPlayer";
import CineError from "@/components/cine/CineError";

export default function CineFilePlayback({ path, fileIndex, title }) {
  const [serverIndex, setServerIndex] = useState(0);
  const { data, isLoading, error, refetch } = useCineSource({ action: "servers", path, fileIndex });
  const servers = data?.servers || [];
  return (
    <div className="space-y-3">
      <h2 className="text-xs font-semibold">Original file hosts</h2>
      {isLoading && <p className="flex items-center gap-2 py-8 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading hosts for this file…</p>}
      {error && <CineError error={error} onRetry={refetch} />}
      {data && <>
        <p className="text-[11px] text-muted-foreground">{data.file?.quality}{data.file?.size ? ` · ${data.file.size}` : ""}</p>
        <div className="flex flex-wrap gap-2">{servers.map(server => <button key={server.index} type="button" onClick={() => setServerIndex(server.index)} className={`rounded-full border px-3 py-2 text-xs font-medium ${server.index === serverIndex ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}>{server.label}</button>)}</div>
        {!servers.length && <p className="text-sm text-muted-foreground">This file has no published host right now. Pick another quality above.</p>}
        {servers.length > 0 && <CineResolvedPlayer onFailure={()=>{ const next=servers[servers.findIndex(s=>s.index===serverIndex)+1]; if(next) setServerIndex(next.index); }} key={serverIndex} path={path} fileIndex={fileIndex} serverIndex={serverIndex} title={title} />}
      </>}
    </div>
  );
}