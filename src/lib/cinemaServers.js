import { buildServerUrl } from "@/lib/streamServers";

// Cinema page ke high-quality sources.
// Vidy official embed API use karta hai (movie / tv / query flags), baaki backup sources
// wahi HD players hain jo cleanest picture aur sabse kam ads dete hain.
const SERVERS = [
  {
    n: "Vidy HD",
    tag: "1080p · Subtitles",
    m: "https://www.vidy.st/movie/{ID}?color=22D3EE&autoplay=true",
    tv: "https://www.vidy.st/tv/{ID}/{S}/{E}?color=22D3EE&autoplay=true&nextEpisode=true&episodeSelector=true&autoplayNextEpisode=true",
  },
  {
    n: "VidLink",
    tag: "HD",
    m: "https://vidlink.pro/movie/{ID}?primaryColor=22D3EE",
    tv: "https://vidlink.pro/tv/{ID}/{S}/{E}?primaryColor=22D3EE",
  },
  {
    n: "Videasy",
    tag: "No ads",
    m: "https://player.videasy.net/movie/{ID}?color=22D3EE",
    tv: "https://player.videasy.net/tv/{ID}/{S}/{E}?color=22D3EE",
  },
  {
    n: "VidFast",
    tag: "Ad-free",
    m: "https://vidfast.pro/movie/{ID}?autoPlay=true&theme=22D3EE",
    tv: "https://vidfast.pro/tv/{ID}/{S}/{E}?autoPlay=true&theme=22D3EE",
  },
  {
    n: "VidSrc",
    tag: "Backup",
    m: "https://vsembed.ru/embed/movie/{ID}",
    tv: "https://vsembed.ru/embed/tv/{ID}/{S}/{E}",
  },
];

export function cinemaSources(type, id, season = 1, episode = 1) {
  return SERVERS.map((server) => ({
    n: server.n,
    tag: server.tag,
    url: buildServerUrl(server, type, id, season, episode),
  }));
}