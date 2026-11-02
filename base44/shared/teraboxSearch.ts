// Clone bot me TeraBox titles ka search — inhe kholne ke liye channel access ki zaroorat nahi hoti.

const STOP = new Set(['the', 'and', 'with', 'for', 'from', 'full', 'movie', 'movies', 'download', 'hindi']);

export function searchTokens(query) {
  return String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .slice(0, 4);
}

export async function searchTeraBox(base44, query, limit = 5) {
  const tokens = searchTokens(query);
  if (!tokens.length) return [];
  const pattern = tokens.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  try {
    const page = await base44.asServiceRole.entities.TeraBoxItem.filter(
      { search_key: { $regex: pattern } },
      { limit }
    );
    return (page.items || [])
      .filter((item) => item && item.link)
      .map((item) => ({ title: item.title || item.link, link: item.link }));
  } catch (e) {
    return [];
  }
}