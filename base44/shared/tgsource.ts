import { getBridgeConfig, streamSourceUrl } from './bridge.ts';
import { getSettings, getSettingsById } from './telegram.ts';
import { botApiFileUrl, totalFromContentRange } from './tgstream.ts';

export function mediaType(name, mime = '') {
  const value = String(mime).split(';')[0].trim().toLowerCase();
  if (/^[a-z]+\/[a-z0-9.+-]+$/.test(value) && value !== 'application/octet-stream') return value;
  const extension = String(name || '').toLowerCase().split('.').pop();
  return { mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', mov: 'video/quicktime', mp3: 'audio/mpeg' }[extension] || 'application/octet-stream';
}

async function inspectSource(url, name) {
  const response = await fetch(url, { headers: { Range: 'bytes=0-0' }, signal: AbortSignal.timeout(20000) });
  const type = response.headers.get('content-type') || '';
  const size = totalFromContentRange(response.headers.get('content-range')) || (response.status === 200 ? Number(response.headers.get('content-length')) || 0 : 0);
  await response.body?.cancel();
  if (!response.ok) throw new Error(`Media server returned HTTP ${response.status}. Check source-channel access and whether the original message still exists.`);
  if (/text\/html|application\/json/i.test(type)) throw new Error('The streaming service returned a web page or an error instead of file bytes. Its media endpoint must be repaired.');
  return { url, size, mime: mediaType(name, type), accepts_ranges: response.status === 206 };
}

export async function playableSource(base44, reference) {
  let ref = reference;
  if (ref.file_index_id && !ref.file_id) {
    const file = await base44.asServiceRole.entities.FileIndex.get(ref.file_index_id)
      .catch((e) => e.status === 404 ? null : Promise.reject(e));
    if (file) ref = { ...ref, ...file };
  }
  const cfg = await getBridgeConfig(base44);
  let serverError = '';
  try {
    return await streamSourceUrl(cfg, ref, (url) => inspectSource(url, ref.file_name));
  } catch (error) { serverError = error.message; }

  try {
    const settings = ref.settings_id ? await getSettingsById(base44, ref.settings_id) : await getSettings(base44);
    const source = await botApiFileUrl(settings, ref);
    return { ...(await inspectSource(source.url, ref.file_name)), via: 'botapi' };
  } catch (error) {
    const unavailable = new Error(`${serverError} ${error.message}`.trim());
    unavailable.code = error.code === 'file_too_big' ? 'file_too_big' : 'stream_source_unavailable';
    unavailable.status = error.code === 'file_too_big' ? 413 : 503;
    throw unavailable;
  }
}