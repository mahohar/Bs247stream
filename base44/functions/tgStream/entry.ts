import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getBridgeConfig, streamSourceUrl } from '../../shared/bridge.ts';

// Telegram file ko browser me stream / download karne ka endpoint.
// Bridge (MTProto) se playback URL lete hain aur bytes ko Range support ke saath aage bhejte hain.

function guessType(name, mime) {
  const m = String(mime || "").toLowerCase();
  if (m.includes("video")) return m.split(";")[0].trim();
  const n = String(name || "").toLowerCase();
  if (n.endsWith(".mp4") || n.endsWith(".m4v")) return "video/mp4";
  if (n.endsWith(".webm")) return "video/webm";
  if (n.endsWith(".mkv")) return "video/x-matroska";
  if (n.endsWith(".mov")) return "video/quicktime";
  return "application/octet-stream";
}

export default async function (req) {
  try {
    const url = new URL(req.url);
    const token = String(url.searchParams.get("t") || "").trim();
    const download = url.searchParams.get("dl") === "1";
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

    const base44 = createClientFromRequest(req);
    const page = await base44.asServiceRole.entities.StreamLink.filter({ token }, { limit: 1 });
    const link = page.items[0];
    if (!link) return Response.json({ error: 'invalid_token' }, { status: 404 });
    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return Response.json({ error: 'expired' }, { status: 410 });
    }

    const cfg = await getBridgeConfig(base44);
    let src = "";
    try {
      src = (await streamSourceUrl(cfg, {
        chat_id: link.chat_id,
        message_id: link.message_id,
        file_name: link.file_name,
      })).url;
    } catch (e) {
      return Response.json({ error: 'stream_not_configured' }, { status: 503 });
    }

    const range = req.headers.get("range");
    // Streaming body ke liye timeout nahi lagate — warna lambi video beech me kat jati hai
    const upstream = await fetch(src, range ? { headers: { Range: range } } : {});
    if (!upstream.ok && upstream.status !== 206) {
      return Response.json({ error: `upstream_${upstream.status}` }, { status: 502 });
    }

    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("content-type") || guessType(link.file_name, link.mime_type));
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "private, max-age=0");
    const length = upstream.headers.get("content-length");
    if (length) headers.set("Content-Length", length);
    const contentRange = upstream.headers.get("content-range");
    if (contentRange) headers.set("Content-Range", contentRange);
    if (download) {
      const safe = String(link.file_name || "file").replace(/["\\]/g, "");
      headers.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(safe)}`);
    }

    return new Response(upstream.body, { status: contentRange ? 206 : 200, headers });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}