import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { normalizeFileName } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const key = String(body.key || "").trim();
    if (!key) return Response.json({ error: 'missing_key' }, { status: 401 });

    const allSettings = await base44.asServiceRole.entities.BotSettings.list({ limit: 50 });
    const settings = (allSettings.items || []).find((s) => s.import_key === key);
    if (!settings) return Response.json({ error: 'bad_key' }, { status: 403 });

    const files = Array.isArray(body.files) ? body.files : [];
    if (!files.length) return Response.json({ error: 'no_files' }, { status: 400 });
    if (files.length > 1000) return Response.json({ error: 'batch_too_large' }, { status: 400 });

    const idsByChat = new Map();
    for (const f of files) {
      const c = String(f.chat_id || "");
      if (!c) continue;
      if (!idsByChat.has(c)) idsByChat.set(c, []);
      idsByChat.get(c).push(String(f.message_id));
    }
    const existingIds = new Set();
    for (const [chatId, ids] of idsByChat) {
      const unique = Array.from(new Set(ids)).slice(0, 500);
      const existing = await base44.asServiceRole.entities.FileIndex.filter(
        { settings_id: settings.id, chat_id: chatId, message_id: { $in: unique } },
        { limit: 500 }
      );
      for (const r of existing.items) existingIds.add(`${chatId}:${r.message_id}`);
    }

    const records = [];
    const seenInBatch = new Set();
    for (const f of files) {
      const name = String(f.file_name || "").trim();
      const chatId = String(f.chat_id || "");
      const messageId = Number(f.message_id);
      if (!name || !chatId || !messageId) continue;
      const batchKey = `${chatId}:${messageId}`;
      if (seenInBatch.has(batchKey) || existingIds.has(batchKey)) continue;
      seenInBatch.add(batchKey);
      const { normalizedName, keywords } = normalizeFileName(name);
      records.push({
        settings_id: settings.id,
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