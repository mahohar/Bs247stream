import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { TERA_PROVIDERS, parseShareLink, fetchTeraFiles } from '../../shared/terabox.ts';

// Purane imported items me title link ka share-code pada hua hai — asli file name yahan se aata hai
const CODE_TITLE = /^[A-Za-z0-9_-]{16,40}$/;
const BATCH = 400;
const CONCURRENCY = 25;
const DEADLINE_MS = 50000;

function cleanName(value) {
  const name = String(value || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return '';
  return name.replace(/\.(mp4|mkv|avi|mov|webm|flv|m4v|ts|wmv|mpg|mpeg|3gp|m3u8)$/i, '').slice(0, 300);
}

// Pehle 2 providers hi kaafi hain — 5 ko ek saath nahi maarna
async function titleFor(link) {
  for (const source of TERA_PROVIDERS.slice(0, 2)) {
    try {
      const files = await fetchTeraFiles(source, link, 8000);
      const name = cleanName(files[0]?.name);
      if (name) return { name, size: files[0]?.size || '' };
    } catch {
      // agla provider try karo
    }
  }
  return null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const Jobs = base44.asServiceRole.entities.TitleFixJob;
    const found = await Jobs.filter({ singleton: true }, { limit: 1 });
    let job = found.items[0];
    if (!job) job = await Jobs.create({ singleton: true, running: false, fixed: 0, failed: 0, scanned: 0 });

    const counters = { fixed: job.fixed || 0, failed: job.failed || 0, scanned: job.scanned || 0 };
    if (!job.running) return Response.json({ ok: true, running: false, ...counters });

    const Items = base44.asServiceRole.entities.TeraBoxItem;
    const page = await Items.filter(
      { title_real: { $ne: true }, title_failed: { $ne: true } },
      { sort: '-created_date', limit: BATCH }
    );
    const items = page.items || [];

    if (!items.length) {
      await Jobs.update(job.id, { running: false, last_run: new Date().toISOString(), last_error: '' });
      return Response.json({ ok: true, running: false, done: true, ...counters });
    }

    const startedAt = Date.now();
    const updates = [];
    let fixed = 0;
    let failed = 0;
    let cursor = 0;

    const worker = async () => {
      while (cursor < items.length && Date.now() - startedAt < DEADLINE_MS) {
        const item = items[cursor];
        cursor += 1;
        const current = String(item.title || '').trim();
        if (current && !CODE_TITLE.test(current)) {
          updates.push({ id: item.id, title_real: true });
          continue;
        }
        const link = parseShareLink(item.link);
        const found = link ? await titleFor(link) : null;
        if (found) {
          updates.push({
            id: item.id,
            title: found.name,
            search_key: found.name.toLowerCase(),
            size: (found.size || item.size || '').slice(0, 50),
            title_real: true,
            title_failed: false,
          });
          fixed += 1;
        } else {
          updates.push({ id: item.id, title_failed: true });
          failed += 1;
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => worker()));
    if (updates.length) await Items.bulkUpdate(updates);

    const next = {
      fixed: counters.fixed + fixed,
      failed: counters.failed + failed,
      scanned: counters.scanned + updates.length,
      last_run: new Date().toISOString(),
      last_error: '',
    };
    await Jobs.update(job.id, next);
    return Response.json({ ok: true, running: true, ...next });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}