import { normalizeFileName } from './telegram.ts';
import { memo } from './cache.ts';

const EXT_RE = /\.[a-z0-9]{1,5}$/i;

// Clone/shared database: har bot default me poore index (saare bots ki files) par search karta hai.
// Agar bot ka shared_index off kiya ho to sirf apni files par.
export function searchScope(settings: any) {
  return settings && settings.shared_index === false ? String(settings.id || '') : '';
}

export function countScope(settings: any) {
  const id = searchScope(settings);
  return id ? { settings_id: id } : {};
}

export function cleanQuery(query) {
  return String(query || '').toLowerCase().replace(EXT_RE, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function queryTokens(query) {
  const { keywords } = normalizeFileName(query);
  if (keywords.length) return keywords;
  return Array.from(new Set(cleanQuery(query).split(' ').filter((t) => t.length >= 2))).slice(0, 12);
}

function distance(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

function tokenMatch(token, word) {
  if (word === token) return 2;
  if (token.length >= 3 && word.startsWith(token)) return 1.6;
  if (token.length >= 4 && word.includes(token)) return 1.2;
  if (token.length >= 4 && word.length >= 4 && distance(token, word) <= 1) return 1;
  return 0;
}

export function scoreFile(file, tokens, cleaned) {
  const norm = file.normalized_name ||
    String(file.file_name || '').toLowerCase().replace(EXT_RE, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const words = (file.keywords && file.keywords.length ? file.keywords : norm.split(' ').filter(Boolean)).slice(0, 30);
  let score = 0;
  if (cleaned) {
    if (norm === cleaned) score += 100;
    else if (norm.startsWith(cleaned)) score += 45;
    else if (norm.includes(cleaned)) score += 22;
  }
  let matched = 0;
  for (const t of tokens) {
    let best = 0;
    for (const w of words) {
      const s = tokenMatch(t, w);
      if (s > best) best = s;
      if (best >= 2) break;
    }
    if (!best && t.length >= 3 && norm.includes(t)) best = 1;
    if (best > 0) matched++;
    score += best * 10;
  }
  if (tokens.length > 1 && matched === tokens.length) score += 25;
  score -= Math.min(8, Math.abs(norm.length - cleaned.length) / 25);
  return { score, matched };
}

export function rankFiles(files, query) {
  const tokens = queryTokens(query);
  const cleaned = cleanQuery(query);
  const minimum = tokens.length > 1 ? Math.max(1, Math.ceil(tokens.length * 0.5)) : 1;
  const seen = new Set();
  const out = [];
  for (const f of files || []) {
    if (!f || !f.id) continue;
    // Shared database me same file kai bots ke index me ho sakti hai — ek hi dikhni chahiye
    const key = f.chat_id && f.message_id ? `m:${f.chat_id}:${f.message_id}` : `i:${f.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const r = scoreFile(f, tokens, cleaned);
    if (r.matched < minimum) continue;
    out.push({ ...f, score: Math.round(r.score * 10) / 10, matched: r.matched });
  }
  out.sort((a, b) => b.score - a.score || String(a.file_name).localeCompare(String(b.file_name)));
  return { tokens, cleaned, results: out };
}

async function candidates(base44, settingsId, query, tokens, limit) {
  const scope = settingsId ? { settings_id: settingsId } : {};
  const Entity = base44.asServiceRole.entities.FileIndex;
  const collected = [];
  const push = (items) => { for (const it of items || []) collected.push(it); };

  try {
    const page = await Entity.filter({ ...scope, keywords: { $in: tokens } }, { limit });
    push(page.items);
  } catch (e) {}

  if (collected.length < 3) {
    const longest = [...tokens].sort((a, b) => b.length - a.length)[0] || cleanQuery(query);
    const safe = String(longest || '').replace(/[^a-z0-9]/g, '');
    if (safe.length >= 3) {
      try {
        const page = await Entity.filter({ ...scope, normalized_name: { $regex: safe, $options: 'i' } }, { limit });
        push(page.items);
      } catch (e) {}
    }
  }

  // Spelling typo fallback: chhota -> chota jaisa case, short prefix se candidates laake rank karte hain
  if (!collected.length) {
    const cleaned = cleanQuery(query).replace(/[^a-z0-9]/g, '');
    for (const size of [3, 2]) {
      const head = cleaned.slice(0, size);
      if (head.length < size) continue;
      try {
        const page = await Entity.filter(
          { ...scope, normalized_name: { $regex: head, $options: 'i' } },
          { limit: Math.max(limit, 100) }
        );
        push(page.items);
      } catch (e) {}
      if (collected.length) break;
    }
  }
  return collected;
}

// Ek hi query (site aur bot dono) 60 second tak cache se milti hai —
// popular searches par DB call zero, isliye zyada traffic par bhi slow nahi padta.
export async function searchIndex(base44, settingsId, query, limit = 60) {
  const key = `search:${settingsId}|${limit}|${String(query || '').toLowerCase().trim()}`;
  return await memo(key, 60000, async () => {
    const tokens = queryTokens(query);
    const files = await candidates(base44, settingsId, query, tokens, limit);
    return rankFiles(files, query).results;
  });
}

async function closeMatchesRaw(base44, settingsId, head, limit) {
  const scope = settingsId ? { settings_id: settingsId } : {};
  try {
    const page = await base44.asServiceRole.entities.FileIndex.filter(
      { ...scope, normalized_name: { $regex: head, $options: 'i' } },
      { limit: 20 }
    );
    const seen = new Set();
    const names = [];
    for (const f of page.items || []) {
      const n = String(f.file_name || '');
      const key = n.toLowerCase();
      if (!n || seen.has(key)) continue;
      seen.add(key);
      names.push(n);
      if (names.length >= limit) break;
    }
    return names;
  } catch (e) {
    return [];
  }
}

// "Kya matlab tha" wale suggestions bhi cache hote hain
export async function closeMatches(base44, settingsId, query, limit = 5) {
  const head = cleanQuery(query).slice(0, 3).replace(/[^a-z0-9]/g, '');
  if (head.length < 3) return [];
  return await memo(`close:${settingsId}|${limit}|${head}`, 120000, () =>
    closeMatchesRaw(base44, settingsId, head, limit)
  );
}