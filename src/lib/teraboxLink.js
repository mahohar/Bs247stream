export const TERA_PROVIDER_COUNT = 5;

export function teraboxLink(value) {
  let url;
  try {
    url = new URL(value.trim());
    if (url.hostname === 'tbox-abf.pages.dev' || (url.origin === window.location.origin && url.pathname === '/terabox')) {
      url = new URL(url.searchParams.get('link') || url.searchParams.get('url') || '');
    }
  } catch { throw new Error('Paste a complete TeraBox share link.'); }
  const hosts = ['terabox.com', '1024terabox.com', 'teraboxapp.com', 'teraboxlink.com', 'teraboxshare.com', 'terasharelink.com', '1024tera.com', 'freeterabox.com', 'dubox.com', '4funbox.com', 'mirrobox.com', 'nephobox.com'];
  if (url.href.length > 2048 || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || !hosts.some((host) => url.hostname === host || url.hostname.endsWith('.' + host)) || (!/^\/s\/[^/]+/.test(url.pathname) && !(url.pathname.startsWith('/sharing/link') && url.searchParams.has('surl')))) {
    throw new Error('This is not a supported TeraBox share link.');
  }
  url.protocol = 'https:';
  url.hash = '';
  return url.href;
}