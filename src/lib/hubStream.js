import { base44 } from "@/api/base44Client";

// HubStream ke quality-wise stream servers (site embed nahi, uske node ka player URL).
export async function getHubServers({ type, id, season = 1, episode = 1 }) {
  const res = await base44.functions.invoke("hubStream", {
    type: type === "tv" ? "tv" : "movie",
    id,
    season,
    episode,
  });
  const data = res.data || {};
  if (data.error) throw new Error(data.error);
  return data.servers || [];
}

// Ek file ke audio tracks + direct stream URL (language switch ke liye)
export async function getHubTracks(fileId) {
  const res = await base44.functions.invoke("hubTracks", { id: fileId });
  const data = res.data || {};
  if (data.error || !data.stream) throw new Error(data.error || "tracks unavailable");
  return data;
}

const LANGS = [
  "Hindi", "English", "Tamil", "Telugu", "Malayalam", "Kannada", "Marathi", "Bengali",
  "Punjabi", "Gujarati", "Urdu", "Japanese", "Korean", "Chinese", "Spanish", "French",
  "German", "Italian", "Russian", "Arabic", "Portuguese", "Turkish", "Thai",
];

// File name se language badges (player khulne se pehle hi dikh jaate hain)
export function langsFromName(name) {
  const s = String(name || "").toLowerCase();
  return LANGS.filter((l) => s.includes(l.toLowerCase()));
}