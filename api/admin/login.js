import { findAdmin, readJsonBody, sessionSecretReady, setSessionCookie, verifyPassword } from "../_lib/adminAuth.js";
import { configured, data } from "../_lib/base44.js";
import { json } from "../_lib/worker.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, { error: "method_not_allowed" }, 405);
  if (!configured()) {
    return json(res, { error: "config_missing", message: "BASE44_APP_ID / BASE44_API_TOKEN missing in Vercel" }, 503);
  }
  if (!sessionSecretReady()) {
    return json(res, { error: "config_missing", message: "ADMIN_SESSION_SECRET missing in Vercel" }, 503);
  }

  const body = readJsonBody(req);
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || !password) return json(res, { error: "invalid_credentials", message: "Email and password are required." }, 400);

  const admin = await findAdmin();
  if (!admin) return json(res, { error: "not_setup", message: "No admin is set up yet. Open /setup first." }, 409);

  const ok = verifyPassword(password, admin.password_salt, admin.password_hash) &&
    String(admin.email || "").toLowerCase() === email;
  if (!ok) {
    await wait(600);
    return json(res, { error: "invalid_credentials", message: "Wrong email or password." }, 401);
  }

  setSessionCookie(res, { id: admin.id, email: admin.email });
  await data.update("AdminAccount", admin.id, { last_login: new Date().toISOString() }).catch(() => {});
  return json(res, { ok: true, email: admin.email });
}