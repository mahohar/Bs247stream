import { data } from "./base44.js";

export function json(res, body, status = 200) {
  res.status(status);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "private, no-store");
  res.end(JSON.stringify(body));
}

export function num(value, fallback, min, max) {
  const n = Number(value);
  const v = Number.isFinite(n) && n > 0 ? n : fallback;
  return Math.min(max, Math.max(min, v));
}

// Vercel Cron bhejta hai "Authorization: Bearer <CRON_SECRET>".
// Kisi bhi external scheduler ke liye ?key=<WORKER_KEY> chalta hai.
export function authorized(req) {
  const secret = String(process.env.CRON_SECRET || "");
  const header = String(req.headers.authorization || "");
  if (secret && header === `Bearer ${secret}`) return true;
  const key = String(process.env.WORKER_KEY || "");
  const given = String((req.query && req.query.key) || req.headers["x-worker-key"] || "");
  return Boolean(key) && given === key;
}

export async function loadSettings() {
  const rows = await data.filter("BotSettings", { singleton: true }, { limit: 1 });
  return rows[0] || null;
}