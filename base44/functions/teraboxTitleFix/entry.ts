import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { TERA_PROVIDERS, parseShareLink } from '../../shared/terabox.ts';

// Purane imported items me title link ka share-code pada hua hai — asli file name yahan se aata hai
const CODE_TITLE = /^[A-Za-z0-9_-]{16,40}$/;
const BATCH = 400;
const CONCURRENCY = 12;
const DEADLINE_MS = 50000;

function cleanName(value) {
  const name = String(value || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return '';
  return name.replace(/\.(mp4|mkv|avi|mov|webm|flv|m4v|ts|wmv|mpg|mpeg|3gp|m3u8)$/i, '').slice(0, 300);
}

// Sirf title chahiye — isliye seedha JSON padhte hain (playable link zaroori nahi).
// Server error / timeout = "retry" (link kharab nahi hai, provider busy hai).
async function titleFor(link) {
  const source = TERA_PROVIDERS[0];
  const endpoint = new URL(source.url);
  endpoint.searchParams.set(source.param, link);
  let response;
  try {
    response = await fetch(endpoint, { signal: AbortSignal.timeout(9000), redirect: 'follow', headers: { Accept: 'application/json' } });
  } catch {
    return { retry: true };
  }
  if (!response.ok) return { retry: response.status >= 500 || response.status === 429 };
  try {
    const json = await response.json();
    const root = json?.data?.data || json?.data || json;
    const file = (Array.isArray(root?.files) ? root.files[0] : null) || root || {};
    const name = cleanName(root?.title || file.name || file.server_filename || file.file_name || '');
    if (!name || CODE_TITLE.test(name)) return {};
    return { name, size: String(file.sizeFormatted || file.size_formatted || '') };
  } catch {
    return { retry: true };
  }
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
    let retried = 0;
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
        const found = link ? await titleFor(link) : {};
        if (found.name) {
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
          // provider busy (5xx/timeout) ho to ek aur mauka; do try ke baad hi fail maano
          const tries = Number(item.title_tries || 0) + 1;
          const giveUp = !found.retry || tries >= 2;
          updates.push({ id: item.id, title_tries: tries, ...(giveUp ? { title_failed: true } : {}) });
          if (giveUp) failed += 1;
          else retried += 1;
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
    return Response.json({ ok: true, running: true, retried, ...next });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}