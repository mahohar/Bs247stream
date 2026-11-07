// Chhota in-memory cache — ek hi isolate me repeat hone wale kaam (search, settings)
// dobara DB tak nahi jaate. Isse entity rate limit (70 filter/min) lagbhag kabhi nahi lagta.

const store = new Map();
const MAX_ENTRIES = 400;

export async function memo(key, ttlMs, factory) {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) return hit.value;

  const value = await factory();

  if (store.size >= MAX_ENTRIES) {
    for (const [k, v] of store) {
      if (v.expires <= now) store.delete(k);
    }
    if (store.size >= MAX_ENTRIES) {
      const oldest = store.keys().next().value;
      if (oldest !== undefined) store.delete(oldest);
    }
  }
  store.set(key, { value, expires: now + ttlMs });
  return value;
}

export function cacheClear(prefix = "") {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key);
  }
}