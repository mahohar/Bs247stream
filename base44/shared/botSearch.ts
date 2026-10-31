import { shortName } from './telegram.ts';
import { t } from './i18n.ts';

const EXT_RE = /\.[a-z0-9]{1,5}$/i;
export const PAGE_SIZE = 8;

const LANG_WORDS: Array<[string, string, string]> = [
  ["hindi", "hi", "Hindi"],
  ["english", "en", "English"],
  ["tamil", "ta", "Tamil"],
  ["telugu", "te", "Telugu"],
  ["malayalam", "ml", "Malayalam"],
  ["kannada", "kn", "Kannada"],
  ["bengali", "bn", "Bengali"],
  ["marathi", "mr", "Marathi"],
  ["punjabi", "pa", "Punjabi"],
  ["gujarati", "gu", "Gujarati"],
  ["urdu", "ur", "Urdu"],
  ["japanese", "ja", "Japanese"],
  ["korean", "ko", "Korean"],
  ["chinese", "zh", "Chinese"],
  ["spanish", "es", "Spanish"],
  ["russian", "ru", "Russian"],
  ["french", "fr", "French"],
  ["german", "de", "German"],
  ["arabic", "ar", "Arabic"],
  ["turkish", "tr", "Turkish"],
  ["thai", "th", "Thai"],
  ["indonesian", "id", "Indonesian"],
  ["dual", "dual", "Dual Audio"],
  ["dubbed", "dubbed", "Dubbed"],
  ["multi", "multi", "Multi Audio"],
];

export function languageOf(name) {
  const n = String(name || "").toLowerCase();
  for (const [word, code, label] of LANG_WORDS) {
    if (new RegExp(`(^|[^a-z])${word}([^a-z]|$)`).test(n)) return { code, label };
  }
  return { code: "other", label: "Other" };
}

export function languageOptions(results) {
  const map = new Map();
  for (const r of results || []) {
    const { code, label } = languageOf(r.file_name);
    const cur = map.get(code) || { code, label, count: 0 };
    cur.count++;
    map.set(code, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function byLanguage(results, lang) {
  if (!lang || lang === "all") return results || [];
  return (results || []).filter((r) => languageOf(r.file_name).code === lang);
}

export function episodeOf(name) {
  const n = String(name || "");
  let season = 0;
  let episode = 0;
  const full = n.match(/s(?:eason)?\s*0*(\d{1,3})\s*[^a-z0-9]{0,3}\s*e(?:p(?:isode)?)?\s*0*(\d{1,4})/i);
  if (full) {
    season = Number(full[1]) || 0;
    episode = Number(full[2]) || 0;
  }
  if (!episode) {
    const x = n.match(/(?:^|[^a-z0-9])(\d{1,2})x(\d{1,4})(?:[^a-z0-9]|$)/i);
    if (x) {
      season = Number(x[1]) || 0;
      episode = Number(x[2]) || 0;
    }
  }
  if (!season) {
    const s = n.match(/(?:^|[^a-z])s(?:eason)?\s*0*(\d{1,2})(?![0-9])/i);
    if (s) season = Number(s[1]) || 0;
  }
  if (!episode) {
    const e = n.match(/(?:^|[^a-z])e(?:p(?:isode)?)?\s*0*(\d{1,4})(?![0-9])/i);
    if (e) episode = Number(e[1]) || 0;
  }
  return { season, episode };
}

// Ek series ke saare season/episode ek hi naam par aate hain
export function seriesKey(name) {
  let n = String(name || "").toLowerCase().replace(EXT_RE, " ");
  n = n.replace(/s(?:eason)?\s*0*\d{1,3}\s*[^a-z0-9]{0,3}\s*e(?:p(?:isode)?)?\s*0*\d{1,4}/g, " ");
  n = n.replace(/\d{1,2}x\d{1,4}/g, " ");
  n = n.replace(/s(?:eason)?\s*0*\d{1,3}/g, " ");
  n = n.replace(/e(?:p(?:isode)?)?\s*0*\d{1,4}/g, " ");
  n = n.replace(/(2160p|1440p|1080p|720p|480p|360p|4k|web[- ]?dl|webrip|web|bluray|brrip|hdrip|dvdrip|x264|x265|hevc|aac|10bit|esubs|subs)/g, " ");
  for (const [word] of LANG_WORDS) {
    n = n.replace(new RegExp(`(^|[^a-z])${word}([^a-z]|$)`, "g"), " ");
  }
  return n.replace(/[^a-z0-9]+/g, " ").trim() || String(name || "").toLowerCase();
}

// Title wise grouping, andar season/episode kramwar
export function orderResults(results) {
  const groups = new Map();
  for (const r of results || []) {
    const key = seriesKey(r.file_name);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const list = [];
  for (const [key, items] of groups) {
    items.sort((a, b) => {
      const ea = episodeOf(a.file_name);
      const eb = episodeOf(b.file_name);
      return (ea.season - eb.season) || (ea.episode - eb.episode)
        || String(a.file_name).localeCompare(String(b.file_name));
    });
    const best = items.reduce((m, i) => Math.max(m, Number(i.score) || 0), 0);
    list.push({ key, best, items });
  }
  list.sort((a, b) => b.best - a.best || a.key.localeCompare(b.key));
  return list.flatMap((g) => g.items);
}

function esc(s) {
  return String(s || "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]));
}

export function buttonLabel(name) {
  const base = String(name || "").replace(EXT_RE, "").replace(/\s+/g, " ").trim();
  if (!base) return "File";
  return base.length > 58 ? base.slice(0, 56) + "…" : base;
}

export function buildListing({ code, query, results, lang = "all", page = 0, uiLang = "hinglish" }) {
  const L = uiLang;
  const ordered = results || [];
  const view = byLanguage(ordered, lang);
  const pages = Math.max(1, Math.ceil(view.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(0, Number(page) || 0), pages - 1);
  const start = safePage * PAGE_SIZE;
  const slice = view.slice(start, start + PAGE_SIZE);
  const langs = languageOptions(ordered);
  const langLabel = lang && lang !== "all"
    ? ((langs.find((l) => l.code === lang) || {}).label || "")
    : "";

  const keyboard = slice.map((item, i) => [{
    text: buttonLabel(item.file_name),
    callback_data: `p:${code}:${lang || "all"}:${start + i}`,
  }]);

  if (pages > 1) {
    const nav = [];
    if (safePage > 0) nav.push({ text: t(L, "prev"), callback_data: `v:${code}:${lang || "all"}:${safePage - 1}` });
    nav.push({ text: `${safePage + 1}/${pages}`, callback_data: `v:${code}:${lang || "all"}:${safePage}` });
    if (safePage < pages - 1) nav.push({ text: t(L, "next"), callback_data: `v:${code}:${lang || "all"}:${safePage + 1}` });
    keyboard.push(nav);
  }

  if (langs.length > 1) {
    const row = [{ text: t(L, "all_label", { n: ordered.length }), callback_data: `f:${code}:all` }];
    for (const l of langs) row.push({ text: `${l.label} (${l.count})`, callback_data: `f:${code}:${l.code}` });
    for (let i = 0; i < row.length; i += 2) keyboard.push(row.slice(i, i + 2));
  }

  const plural = view.length === 1 ? "" : (L === "hindi" ? "ें" : "s");
  const text = [
    `🔍 <b>${esc(query)}</b>`,
    t(L, "listing_title", {
      n: view.length,
      plural,
      lang: langLabel ? ` · ${langLabel}` : "",
      page: safePage + 1,
      pages,
    }),
    "",
    t(L, "listing_hint"),
  ].join("\n");

  return { text, keyboard, page: safePage, pages, total: view.length };
}

export function replyName(name) {
  return shortName(name);
}