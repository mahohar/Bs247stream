// Heroku par chal rahe filebot (Pyrogram streamer) se connection.
// Bot token sirf server-side rehta hai — browser ko kabhi nahi jata.

export function cleanUrl(raw) {
  let url = String(raw || "").trim();
  if (!url) return "";
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  url = url.replace(/\/+$/, "");
  try {
    const parsed = new URL(url);
    return parsed.host ? url : "";
  } catch (e) {
    return "";
  }
}

export function filebotConfigured(cfg) {
  return !!(cfg && cleanUrl(cfg.filebot_url) && cfg.filebot_token);
}

export function filebotReady(cfg) {
  return filebotConfigured(cfg) && cfg.enabled !== false && cfg.filebot_status === "ok";
}

function headers(token) {
  return {
    "Content-Type": "application/json",
    "X-Bridge-Key": String(token || ""),
  };
}

async function botApi(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(data.description || `Telegram ${method} failed`);
  return data.result || {};
}

// Filebot ke /stream endpoint se playback URL
export async function filebotStreamUrl(cfg, ref) {
  const res = await fetch(`${cleanUrl(cfg.filebot_url)}/stream`, {
    method: "POST",
    headers: headers(cfg.filebot_token),
    body: JSON.stringify({
      chat_id: String(ref.chat_id),
      message_id: Number(ref.message_id),
      file_name: ref.file_name || "",
    }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => ({}));
  const url = String(data.url || "");
  if (!res.ok || !/^https?:\/\//i.test(url)) throw new Error(`Filebot ${res.ok ? 'did not return a playable media URL' : `returned HTTP ${res.status}`}. Check its streaming API and source-channel access.`);
  return url;
}

// Service live hai? token sahi hai? bot channels me hai?
export async function filebotCheck(cfg, chatIds = []) {
  const base = cleanUrl(cfg.filebot_url);
  const out = { stream: false, account: "", error: "", channels: [] };

  try {
    const me = await botApi(cfg.filebot_token, "getMe", {});
    out.account = me.username ? `@${me.username}` : String(me.id || "");
  } catch (e) {
    out.error = `Bot token sahi nahi hai — ${e.message}`;
    return out;
  }

  try {
    const res = await fetch(base, { signal: AbortSignal.timeout(15000) });
    if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    out.error = `Heroku app se connect nahi hua — ${e.message}`;
    return out;
  }

  try {
    const res = await fetch(`${base}/health`, {
      headers: headers(cfg.filebot_token),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    out.stream = res.ok && data.ok !== false;
    if (out.stream && data.account) out.account = String(data.account);
  } catch (e) {
    out.stream = false;
  }

  if (!out.stream) {
    out.error = "Bot live hai, par isme stream API (/health + /stream) nahi hai. Isi bot token ke saath bridge server chalana padega — tabhi yahan se stream link banega.";
  }

  for (const chatId of Array.from(new Set(chatIds.filter(Boolean)))) {
    try {
      const chat = await botApi(cfg.filebot_token, "getChat", { chat_id: String(chatId) });
      out.channels.push({ chat_id: String(chatId), title: chat.title || "", ok: true, error: "" });
    } catch (e) {
      out.channels.push({
        chat_id: String(chatId),
        title: "",
        ok: false,
        error: String(e.message || "access nahi hai").slice(0, 160),
      });
    }
  }

  return out;
}