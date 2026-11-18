import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Admin console auth — Base44 par hi chalta hai, isliye Vercel env vars ki zaroorat nahi.
// Password: PBKDF2-SHA256 hash. Session: random token, database me sirf uska hash rakha jata hai.
const ENTITY = 'AdminAccount';
const ITERATIONS = 120000;
const SESSION_HOURS = 12;
const enc = new TextEncoder();

const toHex = (bytes: any) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: any) => {
  const clean = String(hex || '').replace(/[^0-9a-f]/gi, '');
  const out = new Uint8Array(Math.floor(clean.length / 2));
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
  return out;
};

const randomHex = (len = 24) => {
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  return toHex(buf);
};

async function sha256(value: any) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(String(value)));
  return toHex(digest);
}

async function derive(password: any, saltHex: any) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromHex(saltHex), iterations: ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return toHex(bits);
}

const same = (a: any, b: any) => {
  const x = String(a || '');
  const y = String(b || '');
  if (!x || x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
};

function cleanToken(value: any) {
  const token = String(value || '').trim();
  return /^[a-f0-9]{32,128}$/i.test(token) ? token : '';
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'session');
    const store = base44.asServiceRole.entities[ENTITY];

    const rows = await store.filter({}, { sort: 'created_date', limit: 1 });
    const admin = (rows.items || [])[0] || null;

    if (action === 'session') {
      const token = cleanToken(body.token);
      let authenticated = false;
      if (token && admin && admin.session_hash && admin.session_expires_at) {
        const alive = new Date(admin.session_expires_at).getTime() > Date.now();
        authenticated = alive && same(await sha256(token), admin.session_hash);
      }
      return Response.json({
        ready: true,
        setup_locked: Boolean(admin),
        authenticated,
        email: authenticated ? admin.email : '',
      });
    }

    if (action === 'setup') {
      if (admin) {
        return Response.json({ error: 'locked', message: 'Setup is already completed. Only the existing admin can sign in.' }, { status: 409 });
      }
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        return Response.json({ error: 'invalid_email', message: 'Enter a valid email address.' }, { status: 400 });
      }
      if (password.length < 8) {
        return Response.json({ error: 'weak_password', message: 'Password must be at least 8 characters.' }, { status: 400 });
      }
      if (password.length > 200) {
        return Response.json({ error: 'weak_password', message: 'Password is too long.' }, { status: 400 });
      }

      const salt = randomHex(16);
      const hash = await derive(password, salt);
      const token = randomHex(32);
      const created = await store.create({
        email,
        password_hash: hash,
        password_salt: salt,
        setup_locked: true,
        created_from: 'base44',
        last_login: new Date().toISOString(),
        session_hash: await sha256(token),
        session_expires_at: new Date(Date.now() + SESSION_HOURS * 3600 * 1000).toISOString(),
      });

      // Race guard: do parallel setups me se sirf pehla record admin rehta hai.
      const again = await store.filter({}, { sort: 'created_date', limit: 1 });
      const first = (again.items || [])[0];
      if (!first || first.id !== created.id) {
        await store.delete(created.id).catch(() => {});
        return Response.json({ error: 'locked', message: 'Setup is already completed. Only the existing admin can sign in.' }, { status: 409 });
      }

      return Response.json({ ok: true, email, locked: true, token });
    }

    if (action === 'login') {
      if (!admin) {
        return Response.json({ error: 'not_setup', message: 'No admin is set up yet. Open /setup to create one.' }, { status: 409 });
      }
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) {
        return Response.json({ error: 'invalid_credentials', message: 'Email and password are required.' }, { status: 400 });
      }

      const hash = await derive(password, admin.password_salt);
      const ok = same(hash, admin.password_hash) && String(admin.email || '').trim().toLowerCase() === email;
      if (!ok) {
        await new Promise((r) => setTimeout(r, 500));
        return Response.json({ error: 'invalid_credentials', message: 'Wrong email or password.' }, { status: 401 });
      }

      const token = randomHex(32);
      await store.update(admin.id, {
        last_login: new Date().toISOString(),
        session_hash: await sha256(token),
        session_expires_at: new Date(Date.now() + SESSION_HOURS * 3600 * 1000).toISOString(),
      });

      return Response.json({ ok: true, email: admin.email, token });
    }

    if (action === 'logout') {
      if (admin) {
        await store.update(admin.id, { session_hash: '', session_expires_at: '' }).catch(() => {});
      }
      return Response.json({ ok: true });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: 'server_error', message: error.message }, { status: 500 });
  }
}