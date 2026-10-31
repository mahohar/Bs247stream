// Player providers — each server builds its URL from the TMDB ID.
// None of them host files; playback is done by a third-party player.

export const SERVER_CATEGORIES = ["Premium", "Multi", "Embed", "Direct", "Backup"];

export const SERVERS = [
  // Premium (clean players)
  { n: "NovaPlay", tag: "Fastest", cat: "Premium", recommended: true,
    m: "https://vaplayer.ru/embed/movie?tmdb={ID}",
    tv: "https://vaplayer.ru/embed/tv?tmdb={ID}&season={S}&episode={E}" },
  { n: "ZenithStream", tag: "Ad-Free", cat: "Premium", recommended: true,
    m: "https://vidfast.pro/movie/{ID}?autoPlay=true",
    tv: "https://vidfast.pro/tv/{ID}/{S}/{E}?autoPlay=true" },
  { n: "AuroraHQ", tag: "HD", cat: "Premium",
    m: "https://vidlink.pro/movie/{ID}",
    tv: "https://vidlink.pro/tv/{ID}/{S}/{E}" },
  { n: "OrbitPlay", tag: "No-Ads", cat: "Premium",
    m: "https://player.videasy.net/movie/{ID}",
    tv: "https://player.videasy.net/tv/{ID}/{S}/{E}" },
  { n: "JoyStream", tag: "Clean", cat: "Premium",
    m: "https://vidjoy.pro/embed/movie/{ID}",
    tv: "https://vidjoy.pro/embed/tv/{ID}/{S}/{E}" },
  { n: "BingePro", tag: "Fast", cat: "Premium",
    m: "https://vidbinge.dev/embed/movie/{ID}",
    tv: "https://vidbinge.dev/embed/tv/{ID}/{S}/{E}" },

  // Embed
  { n: "PixelNest", tag: "Multi", cat: "Embed",
    m: "https://vidnest.fun/movie/{ID}",
    tv: "https://vidnest.fun/tv/{ID}/{S}/{E}" },
  { n: "QuasarCore", tag: "Embed", cat: "Embed",
    m: "https://player.vidify.top/embed/movie/{ID}",
    tv: "https://player.vidify.top/embed/tv/{ID}?s={S}&e={E}" },
  { n: "SrcVerse", tag: "Clean", cat: "Embed",
    m: "https://vidsrc.cc/v2/embed/movie/{ID}?autoPlay=true",
    tv: "https://vidsrc.cc/v2/embed/tv/{ID}/{S}/{E}?autoPlay=true" },
  { n: "SpencerCast", tag: "HD", cat: "Embed",
    m: "https://spencerdevs.xyz/movie/{ID}",
    tv: "https://spencerdevs.xyz/tv/{ID}/{S}/{E}" },

  // Multi
  { n: "UltraPro", tag: "Ultra", cat: "Multi", recommended: true,
    m: "https://vidsrc.mov/embed/movie/{ID}",
    tv: "https://vidsrc.mov/embed/tv/{ID}/{S}/{E}" },
  { n: "PeachCast", tag: "Clean", cat: "Multi",
    m: "https://peachify.pro/embed/movie/{ID}",
    tv: "https://peachify.pro/embed/tv/{ID}/{S}/{E}" },
  { n: "RockPlay", tag: "HD", cat: "Multi",
    m: "https://vidrock.ru/movie/{ID}",
    tv: "https://vidrock.ru/tv/{ID}/{S}/{E}" },
  { n: "FluxLink", tag: "Multi", cat: "Multi",
    m: "https://embed.su/embed/movie/{ID}",
    tv: "https://embed.su/embed/tv/{ID}/{S}/{E}" },
  { n: "DualCast", tag: "Free", cat: "Multi",
    m: "https://www.2embed.cc/embed/{ID}",
    tv: "https://www.2embed.cc/embedtv/{ID}?s={S}&e={E}" },
  { n: "WarezFlix", tag: "Multi", cat: "Multi",
    m: "https://warezcdn.link/filme/{ID}",
    tv: "https://warezcdn.link/serie/{ID}/{S}/{E}" },
  { n: "FlickyStream", tag: "Auto", cat: "Multi",
    m: "https://flicky.host/embed/movie?id={ID}",
    tv: "https://flicky.host/embed/tv?id={ID}&s={S}&e={E}" },

  // Direct
  { n: "TitanReel", tag: "Direct", cat: "Direct",
    m: "https://111movies.com/movie/{ID}",
    tv: "https://111movies.com/tv/{ID}/{S}/{E}" },
  { n: "BoltView", tag: "Auto", cat: "Direct",
    m: "https://vidup.to/movie/{ID}?autoPlay=true",
    tv: "https://vidup.to/tv/{ID}/{S}/{E}?autoPlay=true" },

  // Backup
  { n: "VortexAuto", tag: "Auto", cat: "Backup",
    m: "https://autoembed.co/movie/tmdb/{ID}",
    tv: "https://autoembed.co/tv/tmdb/{ID}-{S}-{E}" },
  { n: "SilverWave", tag: "HD", cat: "Backup",
    m: "https://embed.smashystream.com/playere.php?tmdb={ID}",
    tv: "https://embed.smashystream.com/playere.php?tmdb={ID}&s={S}&e={E}" },
  { n: "NeonDrop", tag: "Sub", cat: "Backup",
    m: "https://flix.gg/movie?tmdb={ID}",
    tv: "https://flix.gg/tv?tmdb={ID}&season={S}&episode={E}" },
  { n: "WTFStream", tag: "Alt", cat: "Backup",
    m: "https://vidsrc.wtf/api/1/movie/?id={ID}",
    tv: "https://vidsrc.wtf/api/1/tv/?id={ID}&s={S}&e={E}" },
];

export function buildServerUrl(server, type, id, season = 1, episode = 1) {
  const tpl = type === "tv" ? server.tv : server.m;
  return tpl
    .replace(/\{ID\}/g, String(id))
    .replace(/\{S\}/g, String(season))
    .replace(/\{E\}/g, String(episode));
}