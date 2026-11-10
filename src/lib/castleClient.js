export const castleWatchPath = (type, id, season, episode) => {
  const kind = type === "tv" ? "tv" : "movie";
  const base = `/castle/watch/${kind}/${id}`;
  if (kind !== "tv") return base;
  return `${base}?s=${season || 1}&e=${episode || 1}`;
};

export const QUALITY_STYLE = {
  "4K": "border-amber-400/30 bg-amber-400/15 text-amber-300",
  "1080p": "border-primary/30 bg-primary/15 text-primary",
  "720p": "border-emerald-400/30 bg-emerald-400/15 text-emerald-300",
  "480p": "border-white/10 bg-white/[0.06] text-muted-foreground",
};

export const runtimeLabel = (mins) => {
  const total = Number(mins) || 0;
  if (!total) return "";
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
};