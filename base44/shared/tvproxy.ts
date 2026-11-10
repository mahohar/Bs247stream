// HLS proxy helpers — browser me CORS / mixed-content block hone wale IPTV streams
// ko apne hi https endpoint se serve karta hai. Signed URL taaki koi open proxy na bane.

const BLOCKED_HOST = /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?)/i;

export function isAllowedStreamUrl(value) {
  let url;
  try {
    url = new URL(String(value || ''));
  } catch {
    return false;
  }
  if (!['http:', 'https:'].includes(url.protocol)) return false;
  const host = url.hostname;
  if (!host || BLOCKED_HOST.test(host) || !host.includes('.')) return false;
  return true;
}

async function digest(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function signStreamUrl(url, key) {
  const hex = await digest(`${url}|${key}`);
  return hex.slice(0, 24);
}

export async function verifyStreamUrl(url, sig, key) {
  if (!url || !sig) return false;
  const expected = await signStreamUrl(url, key);
  return expected === String(sig);
}

export function baseFromRequest(req) {
  try {
    const url = new URL(req.headers.get('X-Base44-App-Url') || req.url);
    return url.origin;
  } catch {
    return 'https://telefilter.base44.app';
  }
}

function absolute(uri, base) {
  try {
    return new URL(uri, base).toString();
  } catch {
    return uri;
  }
}

async function proxied(url, proxyBase, key) {
  const sig = await signStreamUrl(url, key);
  return `${proxyBase}/functions/tvProxy?u=${encodeURIComponent(url)}&s=${sig}`;
}

async function rewriteUriAttributes(line, base, proxyBase, key) {
  const re = /URI="([^"]+)"/g;
  let out = '';
  let last = 0;
  let m;
  while ((m = re.exec(line))) {
    const target = absolute(m[1], base);
    const wrapped = isAllowedStreamUrl(target) ? await proxied(target, proxyBase, key) : m[1];
    out += line.slice(last, m.index) + `URI="${wrapped}"`;
    last = m.index + m[0].length;
  }
  return out + line.slice(last);
}

// Playlist ke har segment / key / variant URL ko proxy ke through bhejta hai
export async function rewritePlaylist(text, baseUrl, proxyBase, key) {
  const lines = String(text || '').split(/\r?\n/);
  const out = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      out.push(line);
      continue;
    }
    if (trimmed.startsWith('#')) {
      out.push(trimmed.includes('URI="') ? await rewriteUriAttributes(line, baseUrl, proxyBase, key) : line);
      continue;
    }
    const target = absolute(trimmed, baseUrl);
    out.push(isAllowedStreamUrl(target) ? await proxied(target, proxyBase, key) : target);
  }
  return out.join('\n');
}