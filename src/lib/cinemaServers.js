import { buildServerUrl } from "@/lib/streamServers";

// Independently defined browser embeds; no Electron interception or scraper code.
// Current VidFast and Vidnest routes were checked against Streambert's source catalog:
// https://github.com/truelockmc/streambert/blob/main/src/utils/api.js
// Availability, resolution, subtitles and ads depend on the provider and title.
const SERVERS = [
  {
    n: "Atlantic", tag: "HD · primary",
    m: "https://atlantic.st/embed/movie/{ID}",
    tv: "https://atlantic.st/embed/tv/{ID}/{S}/{E}",
  },
  {
    n: "Vidy", tag: "HD when available",
    m: "https://www.vidy.st/movie/{ID}?color=22D3EE&autoplay=true",
    tv: "https://www.vidy.st/tv/{ID}/{S}/{E}?color=22D3EE&autoplay=true",
  },
  {
    n: "VidLink", tag: "Alternative",
    m: "https://vidlink.pro/movie/{ID}?primaryColor=22D3EE",
    tv: "https://vidlink.pro/tv/{ID}/{S}/{E}?primaryColor=22D3EE",
  },
  {
    n: "VidFast", tag: "Alternative",
    m: "https://vidfast.vc/movie/{ID}?autoPlay=true&theme=22D3EE",
    tv: "https://vidfast.vc/tv/{ID}/{S}/{E}?autoPlay=true&theme=22D3EE",
  },
  {
    n: "Vidnest", tag: "Alternative",
    m: "https://vidnest.fun/movie/{ID}",
    tv: "https://vidnest.fun/tv/{ID}/{S}/{E}",
  },
];

export function cinemaSources(type, id, season = 1, episode = 1) {
  return SERVERS.map((server) => ({
    n: server.n,
    tag: server.tag,
    url: buildServerUrl(server, type, id, season, episode),
  }));
}