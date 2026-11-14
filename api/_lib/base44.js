// Base44 data API client for the Vercel worker.
// Database reads/writes carry no integration credits — only Base44
// backend-function runs are charged, and the worker never calls one.
const ORIGIN = String(process.env.BASE44_ORIGIN || "https://telefilter.base44.app").replace(/\/+$/, "");
const APP_ID = String(process.env.BASE44_APP_ID || "");
const TOKEN = String(process.env.BASE44_API_TOKEN || "");

export function configured() {
  return Boolean(APP_ID && TOKEN);
}

// A wrong or expired token does not error — the API answers like an anonymous
// visitor (empty lists). This probe tells the two apart.
export async function tokenValid() {
  if (!configured()) return false;
  try {
    const res = await fetch(`${ORIGIN}/api/apps/${APP_ID}/entities/User?limit=1`, {
      headers: { Authorization: `Bearer ${TOKEN}` },
      signal: AbortSignal.timeout(15000),
    });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function call(path, init = {}) {
  if (!configured()) throw new Error("BASE44_APP_ID / BASE44_API_TOKEN not set");
  const res = await fetch(`${ORIGIN}/api/apps/${APP_ID}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const msg = (data && (data.message || data.error || data.detail)) || `HTTP ${res.status}`;
    throw new Error(`Data API ${path.split("?")[0]}: ${String(msg).slice(0, 180)}`);
  }
  return data;
}

function queryParams(query, opts) {
  const params = new URLSearchParams();
  if (query && Object.keys(query).length) params.set("q", JSON.stringify(query));
  if (opts.sort) params.set("sort", opts.sort);
  if (opts.limit) params.set("limit", String(opts.limit));
  return params.toString();
}

export const data = {
  async filter(entity, query, opts = {}) {
    const qs = queryParams(query, opts);
    const res = await call(`/entities/${entity}${qs ? `?${qs}` : ""}`);
    if (Array.isArray(res)) return res;
    return (res && res.items) || [];
  },
  get(entity, id) {
    return call(`/entities/${entity}/${id}`);
  },
  create(entity, body) {
    return call(`/entities/${entity}`, { method: "POST", body: JSON.stringify(body) });
  },
  update(entity, id, body) {
    return call(`/entities/${entity}/${id}`, { method: "PUT", body: JSON.stringify(body) });
  },
  remove(entity, id) {
    return call(`/entities/${entity}/${id}`, { method: "DELETE" });
  },
  async count(entity, query) {
    const qs = queryParams(query, {});
    const res = await call(`/entities/${entity}/count${qs ? `?${qs}` : ""}`);
    return Number(typeof res === "number" ? res : (res && res.count) || 0);
  },
};