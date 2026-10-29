// Telegram Desktop chat export (JSON) parser.
// Export me messages[].file = "video_files/xyz.mp4", messages[].text = caption,
// aur channel ki raw id hoti hai — usko -100 prefix se API chat_id banate hain.

const MEDIA_TYPES = new Set([
  "video_file",
  "video",
  "document",
  "audio_file",
  "voice_message",
  "video_message",
  "animation",
]);

export function exportText(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.map((p) => (typeof p === "string" ? p : p && p.text ? p.text : "")).join("");
  }
  return "";
}

function baseName(path) {
  const clean = String(path || "");
  const parts = clean.split(/[\\/]/);
  return parts[parts.length - 1] || "";
}

function toChatId(rawId, type) {
  const id = String(rawId == null ? "" : rawId).replace(/\D/g, "");
  if (!id) return "";
  const isChannel = /channel|supergroup|group/i.test(String(type || ""));
  return isChannel ? `-100${id}` : id;
}

export function parseChatExport(data, overrideChatId = "") {
  const groups = [];
  if (Array.isArray(data && data.messages)) groups.push(data);
  if (data && data.chats && Array.isArray(data.chats.list)) groups.push(...data.chats.list);
  else if (data && Array.isArray(data.chats)) groups.push(...data.chats);

  const rows = [];
  const chats = [];
  let skipped = 0;

  for (const group of groups) {
    if (!group || !Array.isArray(group.messages)) continue;
    const chatId = String(overrideChatId || "").trim() || toChatId(group.id, group.type);
    const title = group.name || group.title || chatId || "Chat";
    let count = 0;

    for (const m of group.messages) {
      if (!m || (m.type && m.type !== "message")) continue;
      const mediaType = String(m.media_type || "");
      const file = baseName(m.file);
      const isMedia = !!file && (!mediaType || MEDIA_TYPES.has(mediaType));
      if (!isMedia) continue;
      if (!chatId || !m.id) {
        skipped++;
        continue;
      }
      const caption = exportText(m.text || m.caption).trim();
      let name = caption ? caption.split("\n")[0].trim() : "";
      if (name.length < 3) name = file;
      rows.push({
        file_name: name.slice(0, 300),
        chat_id: chatId,
        message_id: Number(m.id),
        media_type: mediaType || "document",
      });
      count++;
    }

    if (count) chats.push({ title, chat_id: chatId, count });
  }

  return { rows, chats, skipped };
}