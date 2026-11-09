import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';
import { getProfile } from '../../shared/referral.ts';

const BASE = 'https://eliteplex-api.vercel.app';
const ID_RE = /^\d{6,25}$/;

async function upstream(path) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw new Error(`Source responded ${res.status}`);
  const json = await res.json();
  if (json?.ok === false) throw new Error(json.error || 'Source error');
  return json?.data ?? json;
}

function makeToken() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Plex content — unlock ke baad hi asli stream / download links milte hain
async function plexContent(target, opts) {
  const parts = String(target).split(':');
  const kind = parts[0];
  const se = Number(opts.se) || 0;
  const ep = Number(opts.ep) || 0;

  if (kind === 'mb') {
    const id = parts[1] || '';
    if (!ID_RE.test(id)) throw new Error('Invalid title');
    const data = await upstream(`/mb/stream/${id}?se=${se}&ep=${ep}`);
    const streams = (data.streams || [])
      .filter((s) => s.play_url || s.direct_url)
      .map((s) => ({
        quality: typeof s.quality === 'number' ? `${s.quality}p` : String(s.quality || 'Auto'),
        codec: s.codec || '',
        size: Number(s.size) || 0,
        url: s.play_url || s.direct_url,
        direct: s.direct_url || '',
      }));
    return { kind, streams, best: data.best || streams[0]?.url || '' };
  }

  if (kind === 'an') {
    const slug = parts.slice(1).join(':');
    const isMovie = Boolean(opts.movie);
    const q = `id=${encodeURIComponent(slug)}&season=${se || 1}&episode=${ep || 1}${isMovie ? '&is_movie=true' : ''}`;
    const data = await upstream(`/ha/stream?${q}`);
    const servers = (data.servers || [])
      .filter((s) => s.url)
      .map((s) => ({
        name: s.name || 'Server',
        type: s.type || 'iframe',
        url: s.url,
        lang: s.langLabel || s.audio || '',
      }));
    return { kind, servers };
  }

  if (kind === 'hc') {
    const path = parts.slice(1).join(':');
    const [folder, vid] = path.split('/');
    if (!folder || !vid) throw new Error('Invalid video');
    const d = await upstream(`/hc/watch?folder=${encodeURIComponent(folder)}&vid=${encodeURIComponent(vid)}`);
    const mp4 = d.streams?.mp4 || {};
    const streams = Object.entries(mp4)
      .filter(([, url]) => url)
      .map(([q, url]) => ({ quality: q === 'default' ? 'Auto' : q, url: String(url), type: 'mp4' }));
    if (d.streams?.hls) streams.unshift({ quality: 'HLS', url: d.streams.hls, type: 'hls' });
    return { kind, streams, best: d.streams?.hls || String(mp4['1080p'] || mp4['720p'] || mp4.default || '') };
  }

  if (kind === 'dr') {
    const id = String(parts[1] || '').replace(/[^0-9]/g, '');
    if (!id) throw new Error('Invalid title');
    const d = await upstream(`/dr/detail?id=${id}`);
    return {
      kind,
      title: d.title || '',
      releases: [],
      note: d.note || 'This source has no public stream.',
    };
  }

  if (kind === 'fk') {
    const path = parts.slice(1).join(':');
    if (!path) throw new Error('Invalid release');
    const data = await upstream(`/fk/stream?path=${encodeURIComponent(path)}&resolve=true`);
    const releases = (data.releases || []).map((r) => ({
      title: r.title || 'Release',
      quality: r.quality || '',
      mirrors: (r.mirrors || []).filter((m) => m.url).map((m) => ({ label: m.label || 'Download', url: m.url })),
    })).filter((r) => r.mirrors.length);
    return { kind, title: data.title || '', releases };
  }

  throw new Error('Unknown target');
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    if (action === 'start') {
      const target = String(body.target || '').slice(0, 200);
      const label = String(body.label || 'Plex title').slice(0, 140);
      if (!target) return Response.json({ error: 'target_required' }, { status: 400 });

      // Owner sirf server se — body se kabhi nahi. Guest ke liye per-call random id,
      // taaki kisi doosre user ka unlock token match na ho.
      const owner = user?.id || `anon_${makeToken()}`;

      // Signed-in user ne ye title pehle unlock kiya hai to dobara timer nahi
      if (user) {
        const done = await base44.asServiceRole.entities.UnlockRequest.filter(
          { movie_id: target, telegram_user_id: owner, unlocked: true },
          { limit: 1 }
        );
        if (done.items[0]) {
          return Response.json({ token: done.items[0].token, already: true, credits: 0 });
        }
      }

      let credits = 0;
      if (user) {
        const profile = await getProfile(base44, user).catch(() => null);
        credits = profile?.balance || 0;
      }

      const settings = await getSettings(base44).catch(() => null);
      const token = makeToken();
      await base44.asServiceRole.entities.UnlockRequest.create({
        token,
        target_type: 'movie',
        movie_type: 'plex',
        movie_id: target,
        target_label: label,
        direct_play: true,
        settings_id: settings?.id || '',
        telegram_user_id: owner,
        stage: 0,
        unlocked: false,
        delivered: false,
        expires_at: new Date(Date.now() + 90 * 60 * 1000).toISOString(),
      });
      return Response.json({ token, credits });
    }

    if (action === 'content') {
      const token = String(body.token || '').trim();
      if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });
      const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
      const ur = page.items[0];
      if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });
      if (!ur.unlocked) return Response.json({ locked: true, stage: Number(ur.stage) || 0 });
      const data = await plexContent(ur.movie_id, {
        se: body.se,
        ep: body.ep,
        movie: body.movie === true || body.movie === 'true',
      });
      return Response.json({ locked: false, ...data });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message || 'Plex unlock failed' }, { status: 502 });
  }
}