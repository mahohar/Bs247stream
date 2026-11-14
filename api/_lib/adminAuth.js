import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { data } from "./base44.js";

export const COOKIE_NAME = "bs247_admin";
const MAX_AGE_SECONDS = 60 * 60 * 12;

export function sessionSecretReady() {
  return String(process.env.ADMIN_SESSION_SECRET || "").length >= 16;
}

export function readCookie(req, name) {
  const header = String((req.headers && req.headers.cookie) || "");
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx).trim() === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

function sign(payload) {
  const secret = String(process.env.ADMIN_SESSION_SECRET || "");
  if (!secret) return null;
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

/** Verified session payload, or null. Never throws. */
export function readSession(req) {
  if (!sessionSecretReady()) return null;
  const raw = readCookie(req, COOKIE_NAME);
  if (!raw) return null;
  const dot = raw.lastIndexOf(".");
  if (dot < 1) return null;
  const body = raw.slice(0, dot);
  const given = raw.slice(dot + 1);
  const secret = String(process.env.ADMIN_SESSION_SECRET);
  const expected = createHmac("sha256", secret).update(body).digest("base64url");
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let payload = null;
  try {
    payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || !payload.exp || Number(payload.exp) < Date.now()) return null;
  return payload;
}

export function setSessionCookie(res, admin) {
  const token = sign({ id: admin.id, email: admin.email, exp: Date.now() + MAX_AGE_SECONDS * 1000 });
  if (!token) return false;
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE_SECONDS}`
  );
  return true;
}

export function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(String(password), salt, 64).toString("hex");
  return { salt, hash };
}

export function verifyPassword(password, salt, expected) {
  if (!password || !salt || !expected) return false;
  const actual = Buffer.from(scryptSync(String(password), String(salt), 64).toString("hex"), "hex");
  const want = Buffer.from(String(expected), "hex");
  return actual.length === want.length && timingSafeEqual(actual, want);
}

/** The single bootstrap admin record (earliest first). */
export async function findAdmin() {
  const rows = await data.filter("AdminAccount", {}, { sort: "created_date", limit: 1 });
  return rows[0] || null;
}

export function readJsonBody(req) {
  const body = req.body;
  if (!body) return {};
  if (typeof body === "string") {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return body;
}