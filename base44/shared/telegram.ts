export async function getSettings(base44) {
  const page = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
  return page.items[0] || null;
}

export async function ensureSettings(base44) {
  let s = await getSettings(base44);
  if (!s) {
    s = await base44.asServiceRole.entities.BotSettings.create({
      singleton: true,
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

export async function upsertChannel(base44, chat) {
  const id = String(chat.id);
  if (!id || id === "undefined") return;
  const s = await getSettings(base44);
  if (!s) return;
  const channels = (s.channels || []).filter((c) => c && c.id);
  if (channels.some((c) => String(c.id) === id)) return;
  channels.push({ id, title: chat.title || "", username: chat.username || "" });
  await base44.asServiceRole.entities.BotSettings.update(s.id, { channels });
}

export async function removeChannel(base44, chatId) {
  const s = await getSettings(base44);
  if (!s) return;
  const channels = (s.channels || []).filter((c) => c && c.id && String(c.id) !== String(chatId));
  await base44.asServiceRole.entities.BotSettings.update(s.id, { channels });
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

export function adLinkParts(link) {
  const idx = link.indexOf("::");
  if (idx === -1) return { label: "Sponsor Link", url: link };
  return {
    label: link.slice(0, idx).trim() || "Sponsor Link",
    url: link.slice(idx + 2).trim(),
  };
}