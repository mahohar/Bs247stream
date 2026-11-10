import { isAllowedStreamUrl } from './tvproxy.ts';

// Bounded response checks for the small starter list only. This is not a browser playback test.
export async function checkTvMedia(channel) {
  const signal = AbortSignal.timeout(6500);
  let target = channel.url;
  try {
    for (let depth = 0; depth < 3; depth++) {
      if (!isAllowedStreamUrl(target)) return null;
      const response = await fetch(target, { signal, headers: { 'User-Agent': 'Mozilla/5.0', Accept: '*/*' } });
      if (!response.ok) { await response.body?.cancel(); return null; }
      const text = await response.text();
      if (!text.trimStart().startsWith('#EXTM3U') || /METHOD=SAMPLE-AES|KEYFORMAT="(?!identity)/i.test(text)) return null;
      const lines = text.split(/\r?\n/).map((line) => line.trim());
      const resources = lines.filter((line) => line && !line.startsWith('#'));
      if (!resources.length) return null;
      if (lines.some((line) => line.startsWith('#EXT-X-STREAM-INF'))) {
        target = new URL(resources[0], response.url || target).href;
        continue;
      }
      if (!lines.some((line) => line.startsWith('#EXTINF'))) return null;
      const segment = new URL(resources[resources.length - 1], response.url || target).href;
      if (!isAllowedStreamUrl(segment)) return null;
      const media = await fetch(segment, { signal, headers: { Range: 'bytes=0-1023', 'User-Agent': 'Mozilla/5.0' } });
      if (!media.ok || !media.body || /text\/html|application\/json/i.test(media.headers.get('content-type') || '')) {
        await media.body?.cancel(); return null;
      }
      const reader = media.body.getReader();
      const { value } = await reader.read();
      await reader.cancel();
      if (!value?.length || /^\s*(?:<!doctype|<html|\{|#EXTM3U)/i.test(new TextDecoder().decode(value.slice(0, 100)))) return null;
      return { ...channel, checkedAt: new Date().toISOString() };
    }
  } catch {
    // An unreachable/region-restricted response is omitted from this server's checked list.
  }
  return null;
}