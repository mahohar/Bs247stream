import { base44 } from '@/api/base44Client';
import { TERA_PROVIDER_COUNT } from '@/lib/teraboxLink';

// Admin panel me jo APIs on hain wahi player me "API 1..N" ke roop me dikhti hain.
let cache = null;

export async function loadTeraApis() {
  if (cache) return cache;
  try {
    const page = await base44.entities.TeraBoxApi.list({ sort: 'order', limit: 50 });
    const rows = (page.items || []).filter((row) => row && row.enabled !== false && row.url);
    cache = rows.length ? rows.length : TERA_PROVIDER_COUNT;
  } catch {
    cache = TERA_PROVIDER_COUNT;
  }
  return cache;
}

export function resetTeraApisCache() {
  cache = null;
}