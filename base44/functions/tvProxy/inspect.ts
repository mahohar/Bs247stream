export function guessStreamFormat(url) {
  const path = new URL(url).pathname.toLowerCase();
  if (/\.m3u8?$/.test(path)) return 'hls';
  if (/\.(ts|m2ts)$/.test(path)) return 'mpegts';
  if (/\.flv$/.test(path)) return 'flv';
  if (/\.(mp4|webm|ogg)$/.test(path)) return 'native';
  return 'auto';
}

export async function describeStream(response, target) {
  const fallback = guessStreamFormat(target);
  if (!response.ok) {
    await response.body?.cancel();
    return { status: response.status, format: fallback, error: `The stream host returned HTTP ${response.status} from our server.` };
  }
  const reader = response.body?.getReader();
  let bytes = new Uint8Array(0);
  if (reader) {
    try {
      while (bytes.length < 564) {
        const { value, done } = await reader.read();
        if (done) break;
        const part = value.subarray(0, 1024 - bytes.length);
        const joined = new Uint8Array(bytes.length + part.length);
        joined.set(bytes);
        joined.set(part, bytes.length);
        bytes = joined;
      }
    } finally {
      await reader.cancel();
    }
  }
  const prefix = new TextDecoder().decode(bytes).trimStart();
  const type = (response.headers.get('content-type') || '').toLowerCase();
  let format = fallback;
  if (prefix.startsWith('#EXTM3U')) format = 'hls';
  else if (/^FLV/.test(prefix)) format = 'flv';
  else if (bytes[0] === 0x47 && bytes[188] === 0x47 && bytes[376] === 0x47) format = 'mpegts';
  else if (/^\s*<(?:!doctype|html|head|body)/i.test(prefix) || /text\/html|application\/json/.test(type)) {
    return { status: response.status, format: fallback, error: 'The stream host returned a web page or an error instead of playable media.' };
  } else if (/mp2t|mpeg-ts/.test(type)) format = 'mpegts';
  else if (/mpegurl/.test(type)) format = 'hls';
  else if (/video\/(mp4|webm)|audio\/(mp4|ogg)/.test(type) || new TextDecoder().decode(bytes.subarray(4, 8)) === 'ftyp') format = 'native';
  return { status: response.status, format };
}