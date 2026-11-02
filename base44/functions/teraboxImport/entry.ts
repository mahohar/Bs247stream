import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MAX_BATCH = 500;

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = clean(raw.title || raw.name || raw.file_name);
  const link = clean(raw.link || raw.url || raw.terabox_link || raw.terabox_url);
  const thumbnail = clean(raw.thumbnail_url || raw.thumbnail || raw.thumb || raw.poster || raw.image);
  const size = clean(raw.size || raw.file_size);
  if (!link) return null;
  if (!/^https?:\/\//i.test(link)) return null;
  const finalTitle = title || link.split('/').filter(Boolean).pop() || link;
  return {
    title: finalTitle.slice(0, 300),
    link: link.slice(0, 500),
    thumbnail_url: thumbnail.slice(0, 500),
    size: size.slice(0, 60),
    search_key: finalTitle.toLowerCase().slice(0, 300),
    // title CSV se aaya to asli hai; warna background job link se asli naam laayega
    title_real: !!title,
  };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const incoming = Array.isArray(body.items) ? body.items : [];
    if (!incoming.length) return Response.json({ error: 'items is required' }, { status: 400 });
    if (incoming.length > MAX_BATCH) {
      return Response.json({ error: `Max ${MAX_BATCH} items per call` }, { status: 400 });
    }

    const seen = new Set();
    const items = [];
    let invalid = 0;

    for (const raw of incoming) {
      const item = normalizeItem(raw);
      if (!item || seen.has(item.link)) {
        invalid += 1;
        continue;
      }
      seen.add(item.link);
      items.push(item);
    }

    if (!items.length) {
      return Response.json({ inserted: 0, duplicate: 0, skipped: incoming.length, total: incoming.length });
    }

    const page = await base44.asServiceRole.entities.TeraBoxItem.filter(
      { link: { $in: items.map((item) => item.link) } },
      { limit: MAX_BATCH }
    );
    const known = new Set((page?.items || []).map((row) => row.link));
    const fresh = items.filter((item) => !known.has(item.link));

    if (fresh.length) {
      await base44.asServiceRole.entities.TeraBoxItem.bulkCreate(fresh);
    }

    return Response.json({
      inserted: fresh.length,
      duplicate: items.length - fresh.length,
      skipped: invalid,
      total: incoming.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}