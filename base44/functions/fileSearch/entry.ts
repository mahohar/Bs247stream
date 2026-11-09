import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';
import { searchIndex, searchScope } from '../../shared/search.ts';
import { languageOptions, byLanguage } from '../../shared/botSearch.ts';
import { memo } from '../../shared/cache.ts';

const PAGE_SIZE = 20;

// Site par file search — bilkul bot wala hi index aur ranking use hota hai
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const query = String(body.query || '').trim().slice(0, 80);
    if (query.length < 2) {
      return Response.json({ ok: true, items: [], total: 0, all_total: 0, page: 1, pages: 1, langs: [] });
    }

    // Settings har search par DB se nahi padhte — 20s cache (bot username waghairah)
    const settings = await memo('fileSearch:settings', 20000, () => getSettings(base44));

    // Admin ne site search band kiya hai to kuch bhi nahi dikhana
    if (settings && settings.web_search_enabled === false) {
      return Response.json({ ok: true, disabled: true, items: [], total: 0, all_total: 0, page: 1, pages: 1, langs: [] });
    }

    const results = await searchIndex(base44, searchScope(settings), query, 200);
    const lang = String(body.lang || 'all');
    const view = byLanguage(results, lang);
    const pages = Math.max(1, Math.ceil(view.length / PAGE_SIZE));
    const page = Math.min(pages, Math.max(1, Number(body.page) || 1));

    return Response.json({
      ok: true,
      items: view.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((f) => ({
        id: f.id,
        file_name: f.file_name || '',
        media_type: f.media_type || '',
      })),
      total: view.length,
      all_total: results.length,
      page,
      pages,
      langs: languageOptions(results),
      bot_username: settings ? settings.bot_username || '' : '',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}