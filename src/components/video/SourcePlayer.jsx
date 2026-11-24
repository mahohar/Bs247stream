import { useEffect, useState } from 'react';
import NxPlayer from '@/components/plex/NxPlayer';
import HubPlayer from '@/components/stream/HubPlayer';
import HubStreamServers from '@/components/stream/HubStreamServers';
import {savePlace} from '@/lib/playbackMemory';
export default function SourcePlayer(props) {
  const {type,id,season,episode,title}=props;
  const [file,setFile]=useState(null);
  useEffect(()=>{savePlace(title+(type==='tv'?` · S${season} E${episode}`:''));},[title,type,id,season,episode]);
  return <div className="space-y-3">
    {file ? <><HubPlayer key={file.id} file={file} memoryKey={`${type}:${id}:${season}:${episode}`} onFailure={()=>setFile(null)} /><button type="button" className="text-xs font-semibold text-primary" onClick={()=>setFile(null)}>Use embedded servers</button></> : <NxPlayer {...props}/>}
    <HubStreamServers {...props} activeId={file?.id} onPlay={setFile}/>
  </div>;
}