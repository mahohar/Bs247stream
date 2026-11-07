import { TERA_PROVIDERS } from './terabox.ts';

// Admin panel se manage hone wali TeraBox API list.
// Entity khaali ya band ho to built-in 7 providers hi chalti hain.

export type TeraApiSource = { url: string; param: string };

const FALLBACK: TeraApiSource[] = TERA_PROVIDERS.map((source) => ({ url: source.url, param: source.param }));

let cache: { at: number; list: TeraApiSource[] } | null = null;
const TTL_MS = 60000;

export function fallbackTeraApis(): TeraApiSource[] {
  return FALLBACK.map((source) => ({ ...source }));
}

export async function getTeraApis(base44: any): Promise<TeraApiSource[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.list;
  let list: TeraApiSource[] = [];
  try {
    const page = await base44.asServiceRole.entities.TeraBoxApi.list({ sort: 'order', limit: 50 });
    const rows = Array.isArray(page) ? page : page?.items || [];
    list = rows
      .filter((row: any) => row && row.enabled !== false && typeof row.url === 'string' && row.url.trim())
      .map((row: any) => ({ url: row.url.trim(), param: String(row.param || 'url').trim() || 'url' }));
  } catch {
    list = [];
  }
  if (!list.length) list = fallbackTeraApis();
  cache = { at: Date.now(), list };
  return list;
}