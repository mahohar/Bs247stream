import {
  findAdmin,
  hashPassword,
  readJsonBody,
  sessionSecretReady,
  setSessionCookie,
} from "../_lib/adminAuth.js";
import { configured, data } from "../_lib/base44.js";
import { json } from "../_lib/worker.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, { error: "method_not_allowed" }, 405);
  if (!configured()) {
    return json(res, { error: "config_missing", message: "BASE44_APP_ID / BASE44_API_TOKEN missing in Vercel" }, 503);
  }
  if (!sessionSecretReady()) {
    return json(
      res,
      { error: "config_missing", message: "ADMIN_SESSION_SECRET missing in Vercel (min 16 characters)" },
      503
    );
  }

  const body = readJsonBody(req);
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!EMAIL_RE.test(email)) return json(res, { error: "invalid_email", message: "Enter a valid email address." }, 400);
  if (password.length < 8) {
    return json(res, { error: "weak_password", message: "Password must be at least 8 characters." }, 400);
  }
  if (password.length > 200) return json(res, { error: "weak_password", message: "Password is too long." }, 400);

  // One-time bootstrap: once any admin exists, setup is permanently closed.
  const existing = await findAdmin();
  if (existing) return json(res, { error: "locked", message: "Setup is already completed on this deployment." }, 409);

  const { salt, hash } = hashPassword(password);
  let created;
  try {
    created = await data.create("AdminAccount", {
      email,
      password_hash: hash,
      password_salt: salt,
      setup_locked: true,
      created_from: "vercel",
    });
  } catch (e) {
    return json(res, { error: "database", message: String(e.message || e).slice(0, 200) }, 502);
  }

  // Race guard: two simultaneous setups cannot both win — only the earliest record survives.
  const first = await findAdmin();
  if (!first || first.id !== created.id) {
    await data.remove("AdminAccount", created.id).catch(() => {});
    return json(res, { error: "locked", message: "Setup is already completed on this deployment." }, 409);
  }

  setSessionCookie(res, { id: created.id, email: created.email });
  return json(res, { ok: true, email: created.email, locked: true });
}