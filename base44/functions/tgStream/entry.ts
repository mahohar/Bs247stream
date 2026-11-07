import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { playableSource, mediaType } from '../../shared/tgsource.ts';

// Signed external media URLs go directly to the media server, avoiding function
// duration limits. Small Bot API files stay proxied so bot tokens never leak.


// Ek video ke 100+ chunk requests aate hain — token ek hi baar DB se padha jata hai
const linkCache = new Map();
const LINK_TTL = 5 * 60 * 1000;

async function loadLink(base44, token) {
  const now = Date.now();
  const hit = linkCache.get(token);
  if (hit && hit.exp > now) return hit.link;

  const page = await base44.asServiceRole.entities.StreamLink.filter({ token }, { limit: 1 });
  const link = page.items[0] || null;
  if (link) {
    if (linkCache.size > 500) linkCache.clear();
    linkCache.set(token, { link, exp: now + LINK_TTL });
  }
  return link;
}

export default async function (req) {
  try {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Range' } });
    const url = new URL(req.url);
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const token = String(url.searchParams.get('t') || body.token || '').trim();
    const download = url.searchParams.get('dl') === '1';
    const wantInfo = url.searchParams.get('info') === '1' || body.info === true;
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });
    if (!['GET', 'HEAD'].includes(req.method) && !(req.method === 'POST' && wantInfo)) {
      return Response.json({ error: 'method_not_allowed' }, { status: 405 });
    }
    const base44 = createClientFromRequest(req);
    const link = await loadLink(base44, token);
    if (!link) return Response.json({ error: 'invalid_token', message: 'This file link does not exist.' }, { status: 404 });
    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return Response.json({ error: 'expired', message: 'This file link has expired. Generate a new link.' }, { status: 410 });
    }
    const source = await playableSource(base44, link);
    if (wantInfo) return Response.json({ ok: true, via: source.via, size: source.size, mime: source.mime, is_video: !!link.is_video, accepts_ranges: source.accepts_ranges }, { headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });

    if (source.via !== 'botapi') {
      return new Response(null, { status: 307, headers: { Location: source.url, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });
    }

    const requestHeaders = new Headers();
    const range = req.headers.get('range');
    if (range) requestHeaders.set('Range', range);
    // No Range header means the ENTIRE file, not a truncated 4 MB response.
    const upstream = await fetch(source.url, { headers: requestHeaders, signal: AbortSignal.timeout(60000) });
    if (!upstream.ok && upstream.status !== 416) {
      await upstream.body?.cancel();
      return Response.json({ error: `upstream_${upstream.status}`, message: 'Telegram could not deliver the requested file.' }, { status: 502 });
    }
    const headers = new Headers({
      'Content-Type': mediaType(link.file_name, upstream.headers.get('content-type') || source.mime),
      'Cache-Control': 'private, no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Expose-Headers': 'Content-Range, Content-Length, Accept-Ranges',
    });
    for (const name of ['Content-Length', 'Content-Range', 'Accept-Ranges']) {
      if (upstream.headers.has(name)) headers.set(name, upstream.headers.get(name));
    }
    if (download) headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(link.file_name || 'file')}`);
    if (req.method === 'HEAD' || upstream.status === 416) {
      await upstream.body?.cancel();
      return new Response(null, { status: upstream.status, headers });
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    return Response.json({ error: error.code || 'stream_error', message: error.message }, { status: error.status || 500, headers: { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' } });
  }
}