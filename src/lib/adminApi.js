const BASE = "/api";

export class AdminApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Calls the Vercel backend with the admin session cookie included. */
export async function adminRequest(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new AdminApiError("Cannot reach the deployed backend. Open this page on your Vercel site.", 0, "offline");
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new AdminApiError(
      (data && (data.message || data.error)) || `Request failed (${res.status})`,
      res.status,
      data && data.error
    );
  }
  return data || {};
}

export const adminPaths = {
  session: "/admin/session",
  setup: "/admin/setup",
  login: "/admin/login",
  logout: "/admin/logout",
  health: "/health",
  status: "/worker/status",
  forward: "/worker/forward",
  autodelete: "/worker/autodelete",
};

/** Health is readable even when a check fails, so it never throws on status. */
export async function fetchHealth() {
  const res = await fetch(`${BASE}${adminPaths.health}`, { credentials: "include" });
  return res.json();
}