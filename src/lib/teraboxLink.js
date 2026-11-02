export const TERA_PROVIDER_COUNT = 5;

const URL_IN_TEXT = /https?:\/\/[^\s<>"'`]+/i;

const isSharePath = (url) => {
  const path = url.pathname.toLowerCase();
  return /^\/s\/[^/]+/.test(path) || path.startsWith('/sharing/link') || path.startsWith('/wap/share') || url.searchParams.has('surl');
};

export function teraboxLink(value) {
  const raw = String(value || '');
  const match = raw.match(URL_IN_TEXT);
  if (!match) throw new Error('Paste a complete TeraBox share link.');
  let url;
  try {
    url = new URL(match[0].replace(/[).,;!]+$/, ''));
    if (url.hostname === 'tbox-abf.pages.dev' || (url.origin === window.location.origin && url.pathname === '/terabox')) {
      url = new URL(url.searchParams.get('link') || url.searchParams.get('url') || '');
    }
  } catch { throw new Error('Paste a complete TeraBox share link.'); }
  if (url.href.length > 2048 || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || !isSharePath(url)) {
    throw new Error('This is not a supported TeraBox share link.');
  }
  url.protocol = 'https:';
  url.hash = '';
  return url.href;
}