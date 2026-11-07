// Telegram file ke liye public stream / download link banane ke helpers.
// Link token-based hota hai — asli Telegram chat id kabhi browser ko nahi bhejte.

const LINK_DAYS = 7;

export function isVideoFile(name, mime) {
  const n = String(name || "").toLowerCase();
  const m = String(mime || "").toLowerCase();
  if (m.includes("video")) return true;
  return /\.(mp4|mkv|webm|mov|avi|m4v|ts|3gp)$/.test(n);
}

export function appBaseUrl(req) {
  const raw = req && req.headers ? req.headers.get("X-Base44-App-Url") : "";
  return String(raw || "https://telefilter.base44.app").replace(/\/+$/, "");
}

export function streamUrls(baseUrl, token) {
  const base = String(baseUrl || "https://telefilter.base44.app").replace(/\/+$/, "");
  return {
    stream_url: `${base}/functions/tgStream?t=${token}`,
    download_url: `${base}/functions/tgStream?t=${token}&dl=1`,
    watch_url: `${base}/watch?t=${token}`,
  };
}

// Wahi file ek hi baar link banti hai — dobara unlock par purana valid link hi milta hai
export async function ensureStreamLink(base44, settings, file) {
  if (file && file.id) {
    const page = await base44.asServiceRole.entities.StreamLink.filter(
      { file_index_id: file.id },
      { sort: '-created_date', limit: 1 }
    );
    const found = (page.items || [])[0];
    if (found && (!found.expires_at || new Date(found.expires_at) > new Date())) return found;
  }
  return await createStreamLink(base44, settings, file);
}

export async function createStreamLink(base44, settings, file) {
  const token = crypto.randomUUID().replace(/-/g, "");
  return await base44.asServiceRole.entities.StreamLink.create({
    token,
    settings_id: settings ? settings.id : "",
    file_index_id: file.id || "",
    file_name: String(file.file_name || ""),
    chat_id: String(file.chat_id || ""),
    message_id: Number(file.message_id) || 0,
    mime_type: String(file.media_type || ""),
    is_video: isVideoFile(file.file_name, file.media_type),
    expires_at: new Date(Date.now() + LINK_DAYS * 24 * 60 * 60 * 1000).toISOString(),
    plays: 0,
  });
}