import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { parseShareLink } from '../../shared/terabox.ts';
import { fetchTeraMeta } from '../../shared/teraboxMeta.ts';
import { getTeraApis } from '../../shared/teraboxApis.ts';

// Import ke waqt rows ke title/size/thumbnail bharne ke liye (admin only)

const MAX_LINKS = 24;
const CONCURRENCY = 8;
const DEADLINE_MS = 40000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const links = Array.from(
      new Set(
        (Array.isArray(body.links) ? body.links : [])
          .map((link: unknown) => parseShareLink(String(link || '')))
          .filter((link: string | null): link is string => !!link)
      )
    ).slice(0, MAX_LINKS);

    if (!links.length) return Response.json({ items: [] });

    const startedAt = Date.now();
    const providers = await getTeraApis(base44);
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
    return Response.json({ items, checked: links.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}