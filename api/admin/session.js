import { findAdmin, readSession, sessionSecretReady } from "../_lib/adminAuth.js";
import { configured } from "../_lib/base44.js";
import { json } from "../_lib/worker.js";

// Public, read-only state for the setup and console screens. No secrets involved.
export default async function handler(req, res) {
  if (!configured()) {
    return json(res, { ready: false, setup_locked: false, authenticated: false, reason: "config_missing" }, 200);
  }
  if (!sessionSecretReady()) {
    return json(res, { ready: false, setup_locked: false, authenticated: false, reason: "session_secret_missing" }, 200);
  }

  let admin = null;
  try {
    admin = await findAdmin();
  } catch (e) {
    return json(res, { ready: false, setup_locked: false, authenticated: false, reason: "database_unreachable" }, 200);
  }

  const session = readSession(req);
  const authenticated = Boolean(session && admin && session.id === admin.id);
  return json(res, {
    ready: true,
    setup_locked: Boolean(admin),
    authenticated,
    email: authenticated ? admin.email : "",
  });
}