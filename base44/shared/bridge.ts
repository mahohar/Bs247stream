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
  if (res.status === 405) throw new Error("The configured service rejects POST /stream (HTTP 405). A native file2link server with /watch links is not the bridge API this app requires; connect a compatible adapter instead of its homepage.");
  if (!res.ok || !/^https?:\/\//i.test(url)) throw new Error(`MTProto bridge ${res.ok ? 'did not return a playable media URL' : `returned HTTP ${res.status}`}. Check the service deployment, bridge key and source-channel access.`);
  return url;
}

// Koi bhi stream source ready hai? (Filebot pehle, phir bridge)
export function streamConfigured(cfg) {
  return filebotReady(cfg) || bridgeReady(cfg);
}

export async function streamSourceUrl(cfg, ref, validate = null) {
  const errors = [];
  if (filebotReady(cfg)) {
    try {
      const url = await filebotStreamUrl(cfg, ref);
      return { ...(validate ? await validate(url) : { url }), via: 'filebot' };
    } catch (e) { errors.push(String(e.message)); }
  } else if (cfg?.filebot_url) {
    errors.push('The saved filebot connection has not passed its stream-adapter check.');
  }
  if (bridgeReady(cfg)) {
    try {
      const url = await bridgeStreamUrl(cfg, ref);
      return { ...(validate ? await validate(url) : { url }), via: 'bridge' };
    } catch (e) { errors.push(String(e.message)); }
  }
  throw new Error(errors.join(' ') || 'No streaming service is connected. Configure a running MTProto bridge with access to the source channel.');
}