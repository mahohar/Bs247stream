import { TERA_PROVIDERS, parseShareLink, normalizeTeraFiles } from '../../shared/terabox.ts';

export default async function(req) {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  const body = await req.json().catch(() => null);
  const link = parseShareLink(body?.url);
  const provider = body?.provider ?? 0;
  if (!link) return Response.json({ error: 'A valid TeraBox share link is required.' }, { status: 400 });
  if (!Number.isInteger(provider) || provider < 0 || provider >= TERA_PROVIDERS.length) {
    return Response.json({ error: 'Invalid video source.' }, { status: 400 });
  }
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const source = TERA_PROVIDERS[provider];
    const endpoint = new URL(source.url);
    endpoint.searchParams.set(source.param, link);
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(18000), redirect: 'manual', headers: { Accept: 'application/json' } });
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