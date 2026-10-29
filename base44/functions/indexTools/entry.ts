import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { normalizeFileName } from '../../shared/telegram.ts';
import { searchIndex } from '../../shared/search.ts';

async function scan(bot, scope, maxPages = 40) {
  const FileIndex = bot.asServiceRole.entities.FileIndex;
  const seen = new Set();
  const dupIds = [];
  const missing = [];
  let scanned = 0;
  let cursor = null;
  for (let i = 0; i < maxPages; i++) {
    const page = await FileIndex.filter(scope, cursor ? { limit: 500, cursor } : { limit: 500 });
    for (const f of page.items || []) {
      scanned++;
      const key = `${f.chat_id}:${f.message_id}`;
      if (seen.has(key)) dupIds.push(f.id);
      else seen.add(key);
      if (!f.keywords || !f.keywords.length) missing.push(f);
    }
    if (!page.has_more || !page.next_cursor) break;
    cursor = page.next_cursor;
  }
  return { scanned, dupIds, missing };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const action = String(body.action || 'overview');

    const Ent = base44.asServiceRole.entities;
    const settingsPage = await Ent.BotSettings.filter({ singleton: true }, { limit: 1 });
    const settings = settingsPage.items[0] || null;
    const scope = settings ? { settings_id: settings.id } : {};

    if (action === 'search_test') {
      const query = String(body.query || '').trim();
      if (!query) return Response.json({ error: 'Query likho' }, { status: 400 });
      const started = Date.now();
      const results = (await searchIndex(base44, settings ? settings.id : null, query, 80)).slice(0, 12);
      return Response.json({
        ok: true,
        query,
        took_ms: Date.now() - started,
        results: results.map((r) => ({
          id: r.id,
          file_name: r.file_name,
          score: r.score,
          matched: r.matched,
          chat_id: r.chat_id,
          message_id: r.message_id,
        })),
      });
    }

    if (action === 'delete_ids') {
      const ids = Array.isArray(body.ids) ? body.ids.map((i) => String(i)).filter(Boolean) : [];
      if (!ids.length) return Response.json({ error: 'no_ids' }, { status: 400 });
      const chunk = Array.from(new Set(ids)).slice(0, 500);
      await Ent.FileIndex.deleteMany({ id: { $in: chunk } });
      return Response.json({ ok: true, removed: chunk.length });
    }

    if (action === 'clean_duplicates') {
      const { scanned, dupIds } = await scan(base44, scope);
      let removed = 0;
      for (let i = 0; i < dupIds.length; i += 150) {
        const chunk = dupIds.slice(i, i + 150);
        await Ent.FileIndex.deleteMany({ id: { $in: chunk } });
        removed += chunk.length;
      }
      return Response.json({ ok: true, scanned, removed });
    }

    if (action === 'fix_keywords') {
      const { missing } = await scan(base44, scope);
      let updated = 0;
      for (let i = 0; i < missing.length; i += 200) {
        const chunk = missing.slice(i, i + 200).map((f) => {
          const { normalizedName, keywords } = normalizeFileName(f.file_name);
          return { id: f.id, normalized_name: normalizedName, keywords };
        });
        await Ent.FileIndex.bulkUpdate(chunk);
        updated += chunk.length;
      }
      return Response.json({ ok: true, updated });
    }

    const agg = await Ent.FileIndex.aggregate({ query: scope, groupBy: 'chat_id' });
    const channels = settings && settings.channels ? settings.channels : [];
    const channelRows = (agg.rows || []).map((r) => {
      const known = channels.find((c) => c && String(c.id) === String(r.chat_id));
      return {
        chat_id: r.chat_id,
        title: known ? known.title || known.username || "" : "",
        count: r.count || 0,
        known: !!known,
      };
    }).sort((a, b) => b.count - a.count);

    const total = await Ent.FileIndex.count(scope);
    const { scanned, dupIds, missing } = await scan(base44, scope);

    return Response.json({
      ok: true,
      total,
      scanned,
      duplicates: dupIds.length,
      missing_keywords: missing.length,
      channels: channelRows,
      linked_channels: channels.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}