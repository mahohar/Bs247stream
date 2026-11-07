import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, getSettingsById } from '../../shared/telegram.ts';
import { getBridgeConfig, streamSourceUrl } from '../../shared/bridge.ts';
import {
  CHUNK_BYTES,
  MAX_CHUNK_BYTES,
  chunkRange,
  botApiFileUrl,
  totalFromContentRange,
} from '../../shared/tgstream.ts';

// Telegram file ka chunked stream / download.
// Poora file ek response me nahi jata — har request sirf 4 MB (max 8 MB) bytes leti hai,
// aur video player agli chhoti range khud maangta hai. Isse badi file bhi dheere-dheere chalti hai.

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

async function resolveSource(base44, link) {
  const cfg = await getBridgeConfig(base44);
  try {
    const source = await streamSourceUrl(cfg, {
      chat_id: link.chat_id,
      message_id: link.message_id,
      file_name: link.file_name,
    });
    return { url: source.url, via: source.via };
  } catch (e) {}

  const settings =
    (link.settings_id ? await getSettingsById(base44, link.settings_id) : null) || (await getSettings(base44));
  const bot = await botApiFileUrl(settings, { chat_id: link.chat_id, message_id: link.message_id });
  return { url: bot.url, via: "botapi" };
}

// Ek video ke 100+ chunk requests aate hain — token ek hi baar DB se padha jata hai
const linkCache = new Map();
const LINK_TTL = 5 * 60 * 1000;

async function loadLink(base44, token) {
  const now = Date.now();
  const hit = linkCache.get(token);
  if (hit && hit.exp > now) return hit.link;

  const page = await base44.asServiceRole.entities.StreamLink.filter({ token }, { limit: 1 });
  const link = page.items[0] || null;
  if (link) {
    if (linkCache.size > 500) linkCache.clear();
    linkCache.set(token, { link, exp: now + LINK_TTL });
  }
  return link;
}

export default async function (req) {
  try {
    const url = new URL(req.url);
    const token = String(url.searchParams.get("t") || "").trim();
    const download = url.searchParams.get("dl") === "1";
    const wantInfo = url.searchParams.get("info") === "1";
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

    const base44 = createClientFromRequest(req);
    const link = await loadLink(base44, token);
    if (!link) return Response.json({ error: 'invalid_token' }, { status: 404 });
    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return Response.json({ error: 'expired' }, { status: 410 });
    }

    const askedChunk = Number(url.searchParams.get("chunk") || 0);
    const chunk = askedChunk
      ? Math.min(Math.max(Math.floor(askedChunk), 512 * 1024), MAX_CHUNK_BYTES)
      : CHUNK_BYTES;

    let source;
    try {
      source = await resolveSource(base44, link);
    } catch (e) {
      if (e && e.code === "file_too_big") {
        return Response.json(
          {
            error: "file_too_big",
            limit_mb: 20,
            needs_stream_server: true,
            message:
              "This file is bigger than 20 MB, so Telegram's bot API cannot deliver it. Connect the stream server (bridge) once — after that big files stream here in small chunks too.",
          },
          { status: 413 }
        );
      }
      return Response.json({ error: 'stream_not_configured' }, { status: 503 });
    }

    const { start, end } = chunkRange(req.headers.get("range"), chunk);
    const upstream = await fetch(source.url, { headers: { Range: `bytes=${start}-${end}` } });

    if (upstream.status === 416) {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": upstream.headers.get("content-range") || `bytes */${start}` },
      });
    }
    if (!upstream.ok && upstream.status !== 206) {
      return Response.json({ error: `upstream_${upstream.status}` }, { status: 502 });
    }

    const contentType = upstream.headers.get("content-type") || guessType(link.file_name, link.mime_type);
    const contentRange = upstream.headers.get("content-range") || "";
    const length = upstream.headers.get("content-length");
    const total = totalFromContentRange(contentRange);

    if (wantInfo) {
      try {
        await upstream.body?.cancel();
      } catch (e) {}
      return Response.json(
        {
          ok: true,
          via: source.via,
          chunk,
          size: total,
          mime: contentType,
          is_video: !!link.is_video,
          chunked: upstream.status === 206,
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const headers = new Headers();
    headers.set("Content-Type", contentType);
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "private, max-age=0");
    if (length) headers.set("Content-Length", length);
    if (contentRange) headers.set("Content-Range", contentRange);
    if (download) {
      const safe = String(link.file_name || "file").replace(/["\\]/g, "");
      headers.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(safe)}`);
    }

    if (req.method === "HEAD") {
      try {
        await upstream.body?.cancel();
      } catch (e) {}
      return new Response(null, { status: upstream.status === 206 ? 206 : 200, headers });
    }

    // Source Range support karta hai → 206 chunk. Nahi karta → jo mila wahi bhejo.
    return new Response(upstream.body, {
      status: upstream.status === 206 ? 206 : 200,
      headers,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}