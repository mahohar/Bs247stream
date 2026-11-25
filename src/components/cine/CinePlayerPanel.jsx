import {recall,remember} from '@/lib/playbackMemory';
import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { Image } from "@/components/ui/image";
import WatchGate from "@/components/watch/WatchGate";
import useCineSource from "@/components/cine/useCineSource";
import CineFilePicker from "@/components/cine/CineFilePicker";
import CineFilePlayback from "@/components/cine/CineFilePlayback";
import CineError from "@/components/cine/CineError";

export default function CinePlayerPanel({ path, onClose }) {
  const { data, isLoading, error, refetch } = useCineSource({ action: "details", path });
  const [groupId, setGroupId] = useState(()=>recall('group:'+path)||'');
  const [selection, setSelection] = useState(null);
  const groups = data?.groups || [];
  const group = groups.find(item => item.id === groupId) || groups.find(item => item.id !== "full") || groups[0];
  const fileIndex = selection ?? group?.files?.[0]?.index;
  const episodes = groups.filter(g=>g.id!=='full');
  const nextGroup = episodes[episodes.findIndex(g=>g.id===group?.id)+1];
  const selectGroup = id => { remember('group:'+path,id); setGroupId(id); setSelection(null); };
  return (
    <section className="neon-panel overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex min-w-0 gap-3">
          {data?.poster_url && <Image src={data.poster_url} alt={data.title} className="h-24 w-16 shrink-0 rounded-lg object-cover" />}
          <div className="min-w-0"><h1 className="text-base font-semibold sm:text-xl">{data?.title || "Loading title…"}</h1>
            {data?.metadata?.map(line => <p key={line} className="mt-1 text-[11px] text-muted-foreground">{line}</p>)}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close title" className="rounded-lg bg-secondary p-2"><X className="h-4 w-4" /></button>
      </div>
      {isLoading && <p className="flex justify-center p-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></p>}
      {error && <CineError error={error} onRetry={refetch} className="m-4" />}
      {data && <>
        {data.overview && <p className="px-4 pb-4 text-xs leading-relaxed text-muted-foreground">{data.overview}</p>}
        {group?.id !== 'full' && nextGroup && <button type="button" className="mx-4 mb-2 text-xs font-semibold text-primary" onClick={()=>selectGroup(nextGroup.id)}>Next episode</button>}
        <CineFilePicker groups={groups} groupId={group?.id} fileIndex={fileIndex} onGroup={selectGroup} onFile={setSelection} />
        {fileIndex !== undefined && <div className="px-4 pb-4"><WatchGate label={`Watch or download ${data.title}`}><CineFilePlayback key={`${path}:${fileIndex}`} path={path} fileIndex={fileIndex} title={data.title} /></WatchGate></div>}
      </>}
    </section>
  );
}