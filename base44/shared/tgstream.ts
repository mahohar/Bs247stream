// Telegram file ko chhote chunks me todkar stream karne ka engine.
// Har HTTP request sirf ek chunk maangta hai — poora file kabhi ek saath load nahi hota.

export const CHUNK_BYTES = 4 * 1024 * 1024; // default: 4 MB per request
export const MAX_CHUNK_BYTES = 8 * 1024 * 1024; // client maange tab bhi isse bada nahi
export const BOT_API_LIMIT = 20 * 1024 * 1024; // Telegram bot API ki download limit

export function parseRange(header) {
  const match = /bytes=(\d*)-(\d*)/i.exec(String(header || ""));
  if (!match) return null;
  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Number(match[2]) : null;
  if (!Number.isFinite(start) || start < 0) return null;
  return { start, end };
}

// Client ka range chahe jitna bada ho, hum sirf ek chunk bhejte hain
export function chunkRange(header, chunk = CHUNK_BYTES) {
  const parsed = parseRange(header);
  const start = parsed ? parsed.start : 0;
  const wanted = parsed && parsed.end != null ? parsed.end - start + 1 : chunk;
  const size = Math.min(Math.max(wanted, 1), Math.min(chunk, MAX_CHUNK_BYTES));
  return { start, end: start + size - 1 };
}

// Bot API se file ka direct URL — sirf 20 MB tak ke files ke liye
export async function botApiFileUrl(settings, ref) {
  const token = String(settings?.bot_token || "").trim();
  if (!token) throw new Error("The indexing bot is not configured.");
  const fileId = String(ref.file_id || "").trim();
  if (!fileId) throw new Error("This legacy index has no Telegram file ID. Telegram getFile cannot retrieve a file using a channel ID and message number; a working streaming service with access to the source channel is required.");
  if (Number(ref.file_size) > BOT_API_LIMIT) {
    const error = new Error("Telegram's standard bot download API is limited to 20 MB. This file needs a working streaming service with access to its source channel.");
    error.code = "file_too_big";
    throw error;
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/getFile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ file_id: fileId }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) {
    const desc = String(data.description || "getFile failed");
    if (/too big|too large/i.test(desc)) {
      const err = new Error("Telegram's standard bot download API cannot download this file because it exceeds 20 MB. Restore the streaming service to download large files.");
      err.code = "file_too_big";
      throw err;
    }
    throw new Error(desc);
  }
  const path = data.result?.file_path;
  if (!path) throw new Error("no_file_path");
  return {
    url: `https://api.telegram.org/file/bot${token}/${path}`,
    size: Number(data.result?.file_size) || 0,
  };
}

export function totalFromContentRange(value) {
  const match = /bytes\s+\d+-\d+\/(\d+)/i.exec(String(value || ""));
  return match ? Number(match[1]) : 0;
}