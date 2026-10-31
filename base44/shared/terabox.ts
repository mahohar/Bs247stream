const SHARE_HOSTS = ['terabox.com', '1024terabox.com', 'teraboxapp.com', 'teraboxlink.com', 'teraboxshare.com', 'terasharelink.com', '1024tera.com', 'freeterabox.com', 'dubox.com', '4funbox.com', 'mirrobox.com', 'nephobox.com'];
export const TERA_PROVIDERS = [
  { url: 'https://terabox-api-free.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://terabox-api-free2.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://terabox-api-free3.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://teraboxapipaid.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://tbox-abf.pages.dev/', param: 'link' },
];

export function parseShareLink(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    let url = new URL(value.trim());
    if (url.hostname === 'tbox-abf.pages.dev') url = new URL(url.searchParams.get('link') || '');
    const host = url.hostname.toLowerCase();
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null;
    if (!SHARE_HOSTS.some((allowed) => host === allowed || host.endsWith('.' + allowed))) return null;
    if (!/^\/s\/[^/]+/.test(url.pathname) && !(url.pathname.startsWith('/sharing/link') && url.searchParams.has('surl'))) return null;
    url.protocol = 'https:';
    url.hash = '';
    return url.href;
  } catch { return null; }
}

function mediaUrl(value) {
  if (typeof value !== 'string' || value.length > 16000) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

export function normalizeTeraFiles(payload) {
  if (!payload || payload.success === false || payload.ok === false || payload.status === false || payload.status === 'error') return [];
  const root = payload.data?.data || payload.data || payload;
  const entries = Array.isArray(root) ? root : root.files || root.list || payload.files || [root];
  if (!Array.isArray(entries)) return [];
  return entries.slice(0, 50).flatMap((file) => {
    if (!file || file.isDir === true || Number(file.isdir) === 1 || file.isVideo === false) return [];
    const name = String(file.name || file.server_filename || file.file_name || file.filename || file.title || payload.title || 'TeraBox video').slice(0, 300);
    const kind = String(file.file_type || file.category || '').toLowerCase();
    if (/\.(?:pdf|zip|rar|7z|jpg|jpeg|png|gif|mp3|txt|docx?)$/i.test(name) || ['document', 'image', 'audio', 'folder'].includes(kind)) return [];
    const download = mediaUrl(file.downloadUrl || file.fastDownloadUrl || file.download_url || file.download_link || file.fast_download_link || file.direct_link || file.dlink);
    const stream = mediaUrl(file.stream_url || file.rawStreamUrl || file.streamUrl || file.direct_link || file.dlink);
    const hls = mediaUrl(file.rawStreamUrl || file.m3u8_url || file.hls_url || file.hlsUrl);
    const streamIsHls = file.isHls === true || /\.m3u8(?:\?|$)|fast_stream|get_m3u8/i.test(stream);
    const sources = [];
    if (stream && !streamIsHls) sources.push({ url: stream, type: 'direct' });
    if (download && !sources.some((source) => source.url === download)) sources.push({ url: download, type: /\.m3u8(?:\?|$)/i.test(download) ? 'hls' : 'direct' });
    const hlsSource = hls || (streamIsHls ? stream : '');
    if (hlsSource && !sources.some((source) => source.url === hlsSource)) sources.push({ url: hlsSource, type: 'hls' });
    return sources.length ? [{ name, size: String(file.sizeFormatted || file.size_formatted || file.formatted_size || file.size_str || (typeof file.size === 'string' ? file.size : '')).slice(0, 50), sources, download_url: download }] : [];
  });
}