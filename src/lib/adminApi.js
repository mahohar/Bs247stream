import { base44 } from "@/api/base44Client";

const BASE = "/api";
const TOKEN_KEY = "bs247_admin_token";

export class AdminApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Admin auth (setup / login / session / logout) Base44 function se chalta hai,
// isliye site par bhi kaam karta hai — Vercel env vars ki zaroorat nahi.
const AUTH_ACTIONS = {
  "/admin/session": "session",
  "/admin/setup": "setup",
  "/admin/login": "login",
  "/admin/logout": "logout",
};

function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function saveToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage blocked — session sirf is tab tak */
  }
}

async function adminAuthRequest(action, body) {
  let res;
  try {
    res = await base44.functions.invoke("adminConsole", { action, token: readToken(), ...(body || {}) });
  } catch {
    throw new AdminApiError("Cannot reach the server. Check your connection and try again.", 0, "offline");
  }
  const data = res.data || {};
  if (data.error) {
    throw new AdminApiError(data.message || "Request failed.", data.status || 400, data.error);
  }
  if (data.token) saveToken(data.token);
  if (action === "logout") saveToken("");
  return data;
}

/** Admin session/login/setup/logout, plus the Vercel worker endpoints. */
export async function adminRequest(path, { method = "GET", body } = {}) {
  const action = AUTH_ACTIONS[path];
  if (action) return adminAuthRequest(action, body);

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