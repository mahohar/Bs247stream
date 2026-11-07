export const TERA_PROVIDERS = [
  { url: 'https://terabox-api-free.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://terabox-api-free2.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://terabox-api-free3.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://teraboxapipaid.bollywoodfry01.workers.dev/', param: 'url' },
  { url: 'https://tbox-abf.pages.dev/', param: 'link' },
  { url: 'https://samratbdownload.krishnalucky193.workers.dev/', param: 'url' },
  { url: 'https://samrateradownload.smpost-tempmail.workers.dev/', param: 'url' },
];

// TeraBox ke saare public share domains — kisi bhi domain ka link aaye,
// providers ko ek hi canonical link bheji jaati hai.
const TERA_HOSTS = [
  'terabox.com', 'terabox.app', 'terabox.club', 'terabox.link', 'terabox.online', 'terabox.site',
  'terabox.tech', 'terabox.space', 'terabox.website', 'terabox.download', 'teraboxdrive.com',
  'teraboxapp.com', 'teraboxshare.com', 'teraboxlink.com', 'teraboxlink.net', 'teraboxsharefile.com',
  'teraboxdownloader.com', 'teraboxdownload.com', '1024terabox.com', '1024tera.com', '4funbox.com',
  'freeterabox.com', 'terasharefile.com', 'terafileshare.com', 'terafile.io', 'mirrobox.com',
  'nephobox.com', 'momerybox.com', 'tibibox.com', 'puterbox.com', 'turboterabox.com',
];

const bareHost = (host: string) => host.toLowerCase().replace(/^(www|m|web)\./, '');

export function isTeraHost(host: string) {
  const h = bareHost(host || '');
  return TERA_HOSTS.includes(h) || h.includes('terabox');
}

// Koi bhi TeraBox domain → canonical 1024terabox.com share link (path + surl wahi rehte hain)
export function canonicalTeraLink(link: string) {
  try {
    const url = new URL(link);
    if (!isTeraHost(url.hostname)) return link;
    const path = url.pathname.toLowerCase();
    const sharePath = /^\/s\/[^/]+/.test(path) || path.startsWith('/sharing/link') || path.startsWith('/wap/share') || url.searchParams.has('surl');
    if (!sharePath) return link;
    const out = new URL(`https://1024terabox.com${url.pathname}`);
    url.searchParams.forEach((value, key) => out.searchParams.set(key, value));
    return out.href;
  } catch {
    return link;
  }
}

function isSharePath(url: URL) {
  const path = url.pathname.toLowerCase();
  return /^\/s\/[^/]+/.test(path) || path.startsWith('/sharing/link') || path.startsWith('/wap/share') || url.searchParams.has('surl');
}

export function parseShareLink(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const match = value.match(/https?:\/\/[^\s<>"'`]+/i);
  if (!match) return null;
  try {
    let url = new URL(match[0].replace(/[).,;!]+$/, ''));
    if (url.hostname === 'tbox-abf.pages.dev') url = new URL(url.searchParams.get('link') || url.searchParams.get('url') || '');
    if (url.href.length > 2048) return null;
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null;
    if (!isSharePath(url)) return null;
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
  const entries = Array.isArray(root) ? root : root.files || root.list || root.file_list || root.fileList || payload.files || payload.list || [root];
  if (!Array.isArray(entries)) return [];
  return entries.slice(0, 50).flatMap((file) => {
    if (!file || file.isDir === true || Number(file.isdir) === 1 || file.isVideo === false) return [];
    const name = String(file.name || file.server_filename || file.file_name || file.filename || file.title || payload.title || 'TeraBox video').slice(0, 300);
    const kind = String(file.file_type || file.category || '').toLowerCase();
    if (/\.(?:pdf|zip|rar|7z|jpg|jpeg|png|gif|mp3|txt|docx?)$/i.test(name) || ['document', 'image', 'audio', 'folder'].includes(kind)) return [];
    const download = mediaUrl(file.downloadUrl || file.fastDownloadUrl || file.downloadLink || file.fastDownloadLink || file.download_url || file.download_link || file.fast_download_link || file.direct_link || file.dlink || file.url);
    const stream = mediaUrl(file.stream_url || file.rawStreamUrl || file.streamUrl || file.play_url || file.playUrl || file.playurl || file.video_url || file.videoUrl || file.file_url || file.direct_link || file.dlink);
    const hls = mediaUrl(file.rawStreamUrl || file.m3u8_url || file.hls_url || file.hlsUrl || file.m3u8 || file.hls || file.streamHls);
    const streamIsHls = file.isHls === true || /\.m3u8(?:\?|$)|fast_stream|get_m3u8/i.test(stream);
    const sources = [];
    if (stream && !streamIsHls) sources.push({ url: stream, type: 'direct' });
    if (download && !sources.some((source) => source.url === download)) sources.push({ url: download, type: /\.m3u8(?:\?|$)/i.test(download) ? 'hls' : 'direct' });
    const hlsSource = hls || (streamIsHls ? stream : '');
    if (hlsSource && !sources.some((source) => source.url === hlsSource)) sources.push({ url: hlsSource, type: 'hls' });
    return sources.length ? [{ name, size: String(file.sizeFormatted || file.size_formatted || file.formatted_size || file.size_str || (typeof file.size === 'string' ? file.size : '')).slice(0, 50), sources, download_url: download }] : [];
  });
}

// Ek provider se files — fail hone par throw (race ke liye)
async function fetchOnce(source, link, timeout, signal) {
  const endpoint = new URL(source.url);
  endpoint.searchParams.set(source.param, link);
  const response = await fetch(endpoint, {
    signal: signal || AbortSignal.timeout(timeout),
    redirect: 'follow',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('unavailable');
  const text = await response.text();
  if (text.length > 1048576) throw new Error('too large');
  const files = normalizeTeraFiles(JSON.parse(text));
  if (!files.length) throw new Error('empty');
  return files;
}

// Ye worker kabhi kabhi ek request fail karta hai aur agli par chalta hai —
// isliye turant haar maane bina ek extra try (total time budget ke andar).
export async function fetchTeraFiles(source, link, timeout = 10000, signal) {
  const canonical = canonicalTeraLink(link);
  const startedAt = Date.now();
  try {
    return await fetchOnce(source, canonical, timeout, signal);
  } catch (error) {
    if (signal?.aborted || Date.now() - startedAt > 4000) throw error;
    // Canonical domain par na chale to user ka original domain ek baar try karo
    if (canonical !== link) {
      try {
        return await fetchOnce(source, link, timeout, signal);
      } catch {
        throw error;
      }
    }
    return fetchOnce(source, canonical, timeout, signal);
  }
}

// Saare providers ek saath — jo sabse pehle kaam kare wahi jeet ta hai
// providers admin panel se aati hain; na mile to built-in list.
export async function raceTeraFiles(link, timeout = 9000, providers = TERA_PROVIDERS) {
  const controller = new AbortController();
  const list = providers && providers.length ? providers : TERA_PROVIDERS;
  const attempts = list.map(async (source, provider) => {
    const files = await fetchTeraFiles(source, link, timeout, controller.signal);
    controller.abort(); // pehla winner mil gaya — baaki requests band
    return { provider, files };
  });
  try {
    return await Promise.any(attempts);
  } catch {
    return null;
  }
}