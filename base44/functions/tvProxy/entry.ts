import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { isAllowedStreamUrl, verifyStreamUrl, baseFromRequest, rewritePlaylist } from '../../shared/tvproxy.ts';
import { describeStream } from './inspect.ts';

// Live TV stream proxy — HLS playlist aur segments ko https + CORS ke saath serve karta hai,
// isliye browser me channels chalte hain (VLC ki zarurat nahi). Signed URLs only.

async function proxyKey(base44) {
  const page = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
  const s = page.items?.[0] || {};
  return String(s.webhook_secret || s.import_key || 'tv-proxy-fallback-key').trim();
}

export default async function (req) {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Range, Content-Type' };
  try {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (!['GET', 'HEAD', 'POST'].includes(req.method)) return Response.json({ error: 'method_not_allowed' }, { status: 405, headers: cors });
    const inspection = req.method === 'POST';
    const body = inspection ? await req.json().catch(() => ({})) : {};
    if (inspection && body.action !== 'inspect') return Response.json({ error: 'invalid_action' }, { status: 400, headers: cors });
    const url = new URL(req.url);
    const target = String(inspection ? body.u || '' : url.searchParams.get('u') || '').trim();
    const sig = String(inspection ? body.s || '' : url.searchParams.get('s') || '').trim();
    if (!target) return Response.json({ error: 'missing_url' }, { status: 400, headers: cors });
    if (!isAllowedStreamUrl(target)) return Response.json({ error: 'blocked_url' }, { status: 400, headers: cors });

    const base44 = createClientFromRequest(req);
    const key = await proxyKey(base44);
    if (!(await verifyStreamUrl(target, sig, key))) {
      return Response.json({ error: 'bad_signature' }, { status: 403, headers: cors });
    }

    const headers = new Headers({ 'User-Agent': 'Mozilla/5.0 (bs247-tv)', Accept: '*/*' });
    const range = req.headers.get('range');
    if (range) headers.set('Range', range);

    const connecting = new AbortController();
    const connectTimer = setTimeout(() => connecting.abort(), inspection ? 8000 : 12000);
    let upstream;
    try {
      upstream = await fetch(target, {
        headers, redirect: 'follow',
        signal: AbortSignal.any([connecting.signal, AbortSignal.timeout(inspection ? 8000 : 240000)]),
      });
    } finally {
      clearTimeout(connectTimer);
    }
    if (inspection) return Response.json(await describeStream(upstream, target), { headers: { ...cors, 'Cache-Control': 'no-store' } });
    if (!upstream.ok && upstream.status !== 206 && upstream.status !== 416) {
      await upstream.body?.cancel();
      return Response.json(
        { error: `upstream_${upstream.status}`, upstreamStatus: upstream.status, message: `The channel host returned HTTP ${upstream.status}.` },
        { status: 502, headers: cors }
      );
    }

    const type = (upstream.headers.get('content-type') || '').toLowerCase();
    const looksPlaylist = /mpegurl|vnd\.apple/.test(type) || /\.m3u8(\?|$)/i.test(target);

    if (looksPlaylist) {
      const text = await upstream.text();
      if (!text.includes('#EXTM3U')) {
        return Response.json({ error: 'not_a_playlist' }, { status: 502, headers: cors });
      }
      const rewritten = await rewritePlaylist(text, upstream.url || target, baseFromRequest(req), key);
      return new Response(rewritten, {
        status: 200,
        headers: {
          ...cors,
          'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    const out = new Headers(cors);
    out.set('Content-Type', upstream.headers.get('content-type') || 'application/octet-stream');
    out.set('Cache-Control', 'no-store');
    for (const name of ['Content-Length', 'Content-Range', 'Accept-Ranges']) {
      if (upstream.headers.has(name)) out.set(name, upstream.headers.get(name));
    }

    if (req.method === 'HEAD' || upstream.status === 416) {
      await upstream.body?.cancel();
      return new Response(null, { status: upstream.status, headers: out });
    }
    return new Response(upstream.body, { status: upstream.status, headers: out });
  } catch (error) {
    return Response.json(
      { error: error.code || 'proxy_error', message: error.message },
      { status: 502, headers: cors }
    );
  }
}