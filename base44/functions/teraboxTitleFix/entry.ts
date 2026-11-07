import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { parseShareLink } from '../../shared/terabox.ts';
import { fetchTeraMeta } from '../../shared/teraboxMeta.ts';
import { getTeraApis } from '../../shared/teraboxApis.ts';

// Purane imported items me title link ka share-code hota hai aur thumbnail khaali.
// Dono yahan API se bharte hain: pehle titles, titles khatam ho to thumbnails.
const CODE_TITLE = /^[A-Za-z0-9_-]{16,40}$/;
const BATCH = 40;
const CONCURRENCY = 10;
const MAX_TRIES = 3;
const DEADLINE_MS = 45000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const Jobs = base44.asServiceRole.entities.TitleFixJob;
    const found = await Jobs.filter({ singleton: true }, { limit: 1 });
    let job = found.items[0];
    if (!job) job = await Jobs.create({ singleton: true, running: false, fixed: 0, failed: 0, thumbs: 0, scanned: 0 });

    const counters = {
      fixed: job.fixed || 0,
      failed: job.failed || 0,
      thumbs: job.thumbs || 0,
      scanned: job.scanned || 0,
    };
    if (!job.running) return Response.json({ ok: true, running: false, ...counters });

    const Items = base44.asServiceRole.entities.TeraBoxItem;

    // Ek hi queue: jise title chahiye YA thumbnail chahiye — naye records pehle,
    // taaki jo library me sabse upar dikhte hain wahi pehle theek hon
    const NEEDS_META = {
      $or: [
        { title_real: { $ne: true }, title_failed: { $ne: true }, title_tries: { $lt: MAX_TRIES } },
        { thumbnail_url: '', thumb_failed: { $ne: true }, thumb_tries: { $lt: MAX_TRIES } },
        { thumbnail_url: '', thumb_failed: { $ne: true }, thumb_tries: { $exists: false } },
      ],
    };

    const page = await Items.filter(NEEDS_META, { sort: '-created_date', limit: BATCH });
    const items = page.items || [];

    if (!items.length) {
      await Jobs.update(job.id, { running: false, last_run: new Date().toISOString(), last_error: '' });
      return Response.json({ ok: true, running: false, done: true, ...counters });
    }

    const startedAt = Date.now();
    const providers = await getTeraApis(base44);
    const updates = [];
    let fixed = 0;
    let thumbs = 0;
    let failed = 0;
    let cursor = 0;

    const worker = async () => {
      while (cursor < items.length && Date.now() - startedAt < DEADLINE_MS) {
        const item = items[cursor];
        cursor += 1;
        const link = parseShareLink(item.link);
        const meta = link ? await fetchTeraMeta(link, 9000, providers) : null;

        const current = String(item.title || '').trim();
        const titleMissing = !item.title_real || !current || CODE_TITLE.test(current);
        const thumbMissing = !String(item.thumbnail_url || '').trim();
        const patch: Record<string, unknown> = { id: item.id };

        if (titleMissing && meta?.title) {
          patch.title = meta.title;
          patch.search_key = meta.title.toLowerCase();
          patch.title_real = true;
          patch.title_failed = false;
          fixed += 1;
        } else if (titleMissing) {
          const tries = Number(item.title_tries || 0) + 1;
          patch.title_tries = tries;
          if (tries >= MAX_TRIES) patch.title_failed = true;
          failed += 1;
        }

        if (thumbMissing && meta?.thumbnail) {
          patch.thumbnail_url = meta.thumbnail;
          thumbs += 1;
        } else if (thumbMissing) {
          const tries = Number(item.thumb_tries || 0) + 1;
          patch.thumb_tries = tries;
          if (tries >= MAX_TRIES) patch.thumb_failed = true;
        }

        if (meta?.size) patch.size = meta.size;
        if (Object.keys(patch).length > 1) updates.push(patch);
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => worker()));
    if (updates.length) await Items.bulkUpdate(updates);

    // Ek run me kuch bhi na mile = provider down / block — job rok do,
    // warna poora data bewajah "dead" mark ho jayega
    if (fixed === 0 && thumbs === 0 && updates.length >= 10) {
      await Jobs.update(job.id, {
        running: false,
        last_run: new Date().toISOString(),
        last_error: 'TeraBox API abhi respond nahi kar raha — thodi der baad phir start karo.',
      });
      return Response.json({ ok: true, running: false, ...counters });
    }

    const next = {
      fixed: counters.fixed + fixed,
      thumbs: counters.thumbs + thumbs,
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