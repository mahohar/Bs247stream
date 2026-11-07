import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { parseShareLink, normalizeTeraFiles, raceTeraFiles, canonicalTeraLink } from '../../shared/terabox.ts';
import { getTeraApis } from '../../shared/teraboxApis.ts';

export default async function(req) {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  const body = await req.json().catch(() => null);
  const link = parseShareLink(body?.url);
  const provider = body?.provider;
  if (!link) return Response.json({ error: 'A valid TeraBox share link is required.' }, { status: 400 });
  const headers = { 'Cache-Control': 'no-store' };

  // Admin panel me jo APIs on hain (order ke hisaab se) — koi na ho to built-in 7
  const base44 = createClientFromRequest(req);
  const providers = await getTeraApis(base44);

  // Koi provider fix nahi — saare ek saath chalao, jo pehle ready ho wahi do
  if (provider === undefined || provider === null || provider === 'auto') {
    const best = await raceTeraFiles(link, 9000, providers);
    if (best) return Response.json({ ok: true, provider: best.provider, files: best.files, error: null }, { headers });
    return Response.json({ ok: false, provider: null, files: [], error: 'All sources are unavailable right now.' }, { headers });
  }

  if (!Number.isInteger(provider) || provider < 0 || provider >= providers.length) {
    return Response.json({ error: 'Invalid video source.' }, { status: 400 });
  }
  try {
    const source = providers[provider];
    const endpoint = new URL(source.url);
    endpoint.searchParams.set(source.param, canonicalTeraLink(link));
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(12000), redirect: 'follow', headers: { Accept: 'application/json' } });
    if (!response.ok) return Response.json({ ok: false, provider, error: 'This source is unavailable.' }, { headers });
    const text = await response.text();
    if (text.length > 1048576) return Response.json({ ok: false, provider, error: 'The source response is too large.' }, { headers });
    const files = normalizeTeraFiles(JSON.parse(text));
    return Response.json({ ok: files.length > 0, provider, files, error: files.length ? null : 'No playable videos were returned by this source.' }, { headers });
  } catch (error) {
    console.warn('TeraBox source failed', provider + 1, error.name, error.message);
    return Response.json({ ok: false, provider, error: 'The source timed out or returned an invalid response.' }, { headers });
  }
}