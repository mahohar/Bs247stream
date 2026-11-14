import { clearSessionCookie } from "../_lib/adminAuth.js";
import { json } from "../_lib/worker.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, { error: "method_not_allowed" }, 405);
  clearSessionCookie(res);
  return json(res, { ok: true });
}