const prefix = 'bs247:playback:';
export function recall(key) { try { return JSON.parse(localStorage.getItem(prefix + key)); } catch { return null; } }
export function remember(key, value) { try { localStorage.setItem(prefix + key, JSON.stringify(value)); } catch { /* Storage is optional. */ } }
export function savePlace(title) {
  if (!title) return;
  const {pathname,search} = window.location;
  const params = new URLSearchParams(search), clean = new URLSearchParams();
  for (const key of ['s','e','title','link','name']) if (params.has(key)) clean.set(key,params.get(key));
  const section = pathname.split('/')[1];
  remember('last:'+section, {title, url:pathname+(clean.size?'?'+clean:'')});
}
export function positionEvents(key) {
  let last = -1;
  const save = ({currentTarget:v}) => { const t=Math.floor(v.currentTime); if(t>0 && !v.ended && t!==last) { last=t; remember('time:'+key,t); } };
  return { onTimeUpdate:save, onPause:save, onEnded:()=>remember('time:'+key,0), onLoadedMetadata:({currentTarget:v})=>{ const t=Number(recall('time:'+key)); if(t>0 && t<v.duration-2) v.currentTime=t; } };
}