import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { ensureSettings, normalizeFileName } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const key = String(body.key || "").trim();
    if (!key) return Response.json({ error: 'missing_key' }, { status: 401 });

    const settings = await ensureSettings(base44);
    if (key !== settings.import_key) return Response.json({ error: 'bad_key' }, { status: 403 });

    const files = Array.isArray(body.files) ? body.files : [];
    if (!files.length) return Response.json({ error: 'no_files' }, { status: 400 });
    if (files.length > 1000) return Response.json({ error: 'batch_too_large' }, { status: 400 });

    const dupCheckIds = Array.from(new Set(files.map((f) => String(f.message_id))));
    const existing = await base44.asServiceRole.entities.FileIndex.filter(
      { chat_id: String(files[0].chat_id), message_id: { $in: dupCheckIds.slice(0, 500) } },
      { limit: 500 }
    );
    const existingIds = new Set(existing.items.map((r) => String(r.message_id)));

    const records = [];
    const seenInBatch = new Set();
    for (const f of files) {
      const name = String(f.file_name || "").trim();
      const chatId = String(f.chat_id || "");
      const messageId = Number(f.message_id);
      if (!name || !chatId || !messageId || existingIds.has(String(messageId))) continue;
      const batchKey = `${chatId}:${messageId}`;
      if (seenInBatch.has(batchKey)) continue;
      seenInBatch.add(batchKey);
      const { normalizedName, keywords } = normalizeFileName(name);
      records.push({
        file_name: name.slice(0, 300),
        normalized_name: normalizedName,
        keywords,
        chat_id: chatId,
        message_id: messageId,
        media_type: String(f.media_type || "document").slice(0, 50),
        source: "bulk_import",
      });
    }
    if (!records.length) return Response.json({ ok: true, inserted: 0 });
    const chunkSize = 500;
    let inserted = 0;
    for (let i = 0; i < records.length; i += chunkSize) {
      const chunk = records.slice(i, i + chunkSize);
      await base44.asServiceRole.entities.FileIndex.bulkCreate(chunk);
      inserted += chunk.length;
    }
    return Response.json({ ok: true, inserted });
  } catch (error) {
    console.error("bulkImport error:", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}