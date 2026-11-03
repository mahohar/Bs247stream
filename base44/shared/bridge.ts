// External MTProto (Telethon) bridge se baat karne ka helper.
// Bridge server-side credentials yahan se aate hain — browser ko kabhi nahi bheje jate.

import { filebotReady, filebotStreamUrl } from './filebot.ts';

export function normalizeUrl(raw) {
  let url = String(raw || "").trim();
  if (!url) return "";
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  url = url.replace(/\/+$/, "");
  try {
    const parsed = new URL(url);
    if (!parsed.host) return "";
    return url;
  } catch (e) {
    return "";
  }
}

export async function getBridgeConfig(base44) {
  const page = await base44.asServiceRole.entities.BridgeConfig.filter({ singleton: true }, { limit: 1 });
  return page.items[0] || null;
}

export function bridgeReady(cfg) {
  return !!(cfg && cfg.enabled !== false && cfg.bridge_url && cfg.bridge_key);
}

function headers(cfg) {
  return {
    "Content-Type": "application/json",
    "X-Bridge-Key": String(cfg.bridge_key || ""),
  };
}

export async function bridgeHealth(cfg) {
  const res = await fetch(`${normalizeUrl(cfg.bridge_url)}/health`, {
    method: "GET",
    headers: headers(cfg),
    signal: AbortSignal.timeout(12000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Bridge HTTP ${res.status}`);
  return data;
}

export async function bridgeStreamUrl(cfg, ref) {
  const res = await fetch(`${normalizeUrl(cfg.bridge_url)}/stream`, {
    method: "POST",
    headers: headers(cfg),
    body: JSON.stringify({
      chat_id: String(ref.chat_id),
      message_id: Number(ref.message_id),
      file_name: ref.file_name || "",
    }),
    signal: AbortSignal.timeout(12000),
  });
  const data = await res.json().catch(() => ({}));
  const url = String(data.url || "");
  if (!res.ok || !url) throw new Error(data.error || `Bridge HTTP ${res.status}`);
  return url;
}

// Koi bhi stream source ready hai? (Filebot pehle, phir bridge)
export function streamConfigured(cfg) {
  return filebotReady(cfg) || bridgeReady(cfg);
}

export async function streamSourceUrl(cfg, ref) {
  if (filebotReady(cfg)) {
    try {
      return { url: await filebotStreamUrl(cfg, ref), via: 'filebot' };
    } catch (e) {}
  }
  if (bridgeReady(cfg)) {
    return { url: await bridgeStreamUrl(cfg, ref), via: 'bridge' };
  }
  throw new Error('no_stream_source');
}