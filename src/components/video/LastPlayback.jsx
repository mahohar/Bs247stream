import { Link } from 'react-router-dom';
import { recall } from '@/lib/playbackMemory';
export default function LastPlayback({section}) {
  const item=recall('last:'+section);
  if(!item?.url?.startsWith('/'+section+'/') && !item?.url?.startsWith('/'+section+'?')) return null;
  return <Link to={item.url} className="my-3 block rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold text-primary">Continue watching: {item.title}</Link>;
}