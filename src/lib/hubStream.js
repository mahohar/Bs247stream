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