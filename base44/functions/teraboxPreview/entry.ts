import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { parseShareLink } from '../../shared/terabox.ts';
import { fetchTeraMeta } from '../../shared/teraboxMeta.ts';
import { getTeraApis } from '../../shared/teraboxApis.ts';

// Public: browse page par jo cards dikh rahe hain unke title + thumbnail turant laata hai.
// Kuch save nahi karta — sirf dikhane ke liye metadata deta hai.

const MAX_LINKS = 24;
const CONCURRENCY = 8;
const DEADLINE_MS = 40000;

export default async function (req) {
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 });
  try {
    const body = await req.json().catch(() => ({}));
    const links = Array.from(
      new Set(
        (Array.isArray(body.links) ? body.links : [])
          .map((link: unknown) => parseShareLink(String(link || '')))
          .filter((link: string | null): link is string => !!link)
      )
    ).slice(0, MAX_LINKS);

    if (!links.length) return Response.json({ items: [] }, { headers: { 'Cache-Control': 'no-store' } });

    const startedAt = Date.now();
    const providers = await getTeraApis(createClientFromRequest(req));
    const items: { link: string; title: string; thumbnail_url: string; size: string }[] = [];
    let cursor = 0;

    const worker = async () => {
      while (cursor < links.length && Date.now() - startedAt < DEADLINE_MS) {
        const link = links[cursor];
        cursor += 1;
        const meta = await fetchTeraMeta(link, 10000, providers);
        if (meta) items.push({ link, title: meta.title, thumbnail_url: meta.thumbnail, size: meta.size });
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, links.length) }, () => worker()));
    return Response.json({ items }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return Response.json({ error: error.message, items: [] }, { status: 500 });
  }
}