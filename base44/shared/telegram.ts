export async function getSettings(base44, publicId) {
  if (publicId) {
    const page = await base44.asServiceRole.entities.BotSettings.filter({ public_id: String(publicId) }, { limit: 1 });
    return page.items[0] || null;
  }
  const page = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
  return page.items[0] || null;
}

export async function getSettingsById(base44, id) {
  if (!id) return null;
  try {
    return await base44.asServiceRole.entities.BotSettings.get(id);
  } catch (e) {
    return null;
  }
}

export async function ensureSettings(base44) {
  let s = await getSettings(base44);
  if (!s) {
    s = await base44.asServiceRole.entities.BotSettings.create({
      singleton: true,
      public_id: crypto.randomUUID().slice(0, 8),
      owner_email: "",
      bot_token: "",
      bot_username: "",
      channel_id: "",
      channel_username: "",
      channels: [],
      unlock_seconds: 60,
      ad_links: ["Sponsor 1 :: https://example.com/link1", "Sponsor 2 :: https://example.com/link2"],
      join_check_required: false,
      auto_delete_minutes: 30,
      welcome_message: "",
      import_key: crypto.randomUUID(),
      webhook_set: false,
    });
  }
  return s;
}

export async function upsertChannel(base44, settings, chat) {
  const id = String(chat.id);
  if (!id || id === "undefined" || !settings) return;
  const channels = (settings.channels || []).filter((c) => c && c.id);
  if (channels.some((c) => String(c.id) === id)) return;
  channels.push({ id, title: chat.title || "", username: chat.username || "" });
  await base44.asServiceRole.entities.BotSettings.update(settings.id, { channels });
}

export async function removeChannel(base44, settings, chatId) {
  if (!settings) return;
  const channels = (settings.channels || []).filter((c) => c && c.id && String(c.id) !== String(chatId));
  await base44.asServiceRole.entities.BotSettings.update(settings.id, { channels });
}

export async function tgApi(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(`Telegram ${method}: ${data.description || "error"}`);
  }
  return data.result;
}

export function normalizeFileName(name) {
  let n = String(name || "").toLowerCase();
  n = n.replace(/\.[a-z0-9]{1,5}$/, "");
  n = n.replace(/[^a-z0-9]+/g, " ").trim();
  const stop = new Set([
    "hd", "hq", "1080p", "720p", "480p", "360p", "web", "webrip", "webdl", "bluray", "brrip",
    "dvdrip", "hdrip", "x264", "x265", "hevc", "aac", "mp3", "xvid", "10bit", "dual", "audio",
    "org", "esubs", "subs", "subtitle", "subtitles", "season", "episode", "ep", "full", "movie",
    "film", "the", "and", "or", "in", "to", "for", "by", "on", "part", "file", "video",
  ]);
  const tokens = n.split(" ").filter((t) => t.length >= 2 && !stop.has(t)).slice(0, 15);
  return { normalizedName: n, keywords: Array.from(new Set(tokens)) };
}

const LANG_WORDS = [
  ["hindi", "Hindi"], ["english", "English"], ["tamil", "Tamil"], ["telugu", "Telugu"],
  ["malayalam", "Malayalam"], ["kannada", "Kannada"], ["bengali", "Bengali"],
  ["marathi", "Marathi"], ["punjabi", "Punjabi"], ["urdu", "Urdu"],
  ["japanese", "Japanese"], ["korean", "Korean"], ["dual", "Dual Audio"], ["dubbed", "Dubbed"],
];

export function variantInfo(name) {
  const n = String(name || "").toLowerCase();
  const q = (n.match(/\b(2160p|1440p|4k|1080p|720p|480p|360p)\b/) || [])[1];
  const langs = [];
  for (const [k, label] of LANG_WORDS) if (n.includes(k)) langs.push(label);
  const parts = [q ? q.toUpperCase() : null, ...Array.from(new Set(langs))].filter(Boolean);
  return parts.length ? parts.join(" · ") : "File";
}

export function shortName(name) {
  const base = String(name || "").replace(/\.[a-z0-9]{1,5}$/i, "").trim();
  return base.length > 60 ? base.slice(0, 57) + "…" : base;
}

export function isBotAdmin(settings, userId) {
  const admins = (settings && settings.admins) || [];
  return admins.map(String).includes(String(userId));
}

export async function sendLog(settings, text) {
  if (!settings || !settings.bot_token || !settings.log_channel) return;
  try {
    await tgApi(settings.bot_token, "sendMessage", {
      chat_id: settings.log_channel,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: true,
    });
  } catch (e) {}
}

// Shortener: site ke /api?api=KEY&url=... endpoint par call karta hai
export async function shortenUrl(settings, url) {
  if (!settings || !settings.shortener_enabled || !settings.shortener_site || !settings.shortener_api) return url;
  try {
    const base = String(settings.shortener_site).trim().replace(/\/+$/, "");
    const endpoint = /\/api$/i.test(base) ? base : `${base}/api`;
    const target = `${endpoint}?api=${encodeURIComponent(String(settings.shortener_api))}&url=${encodeURIComponent(url)}`;
    const res = await fetch(target, { signal: AbortSignal.timeout(12000) });
    const data = await res.json().catch(() => null);
    const out = data && (data.shortenedUrl || data.shortened_url || data.short_link || data.result
      || (data.data && (data.data.shortenedUrl || data.data.shortened_url)));
    return typeof out === "string" && /^https?:\/\//i.test(out) ? out : url;
  } catch (e) {
    return url;
  }
}

export function adLinkParts(link) {
  const idx = link.indexOf("::");
  if (idx === -1) return { label: "Sponsor Link", url: link };
  return {
    label: link.slice(0, idx).trim() || "Sponsor Link",
    url: link.slice(idx + 2).trim(),
  };
}