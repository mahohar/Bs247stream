import CryptoJS from 'npm:crypto-js@4.2.0';

// Nxsha public player/download nodes. The node API encrypts its responses with a
// fixed public key (same one its own web player ships), so we seal/unseal here.
const KEY = '082b3ead9d74d2171f312110057b6faf906c2c8b800424ae944f963d31b109d0';
const BASE = 'https://nxsha.space';

function seal(payload) {
  const body = {
    ...payload,
    _req_ts: Date.now(),
    _req_salt: Math.random().toString(36).slice(2, 12),
  };
  return CryptoJS.AES.encrypt(JSON.stringify(body), KEY).toString();
}

function unseal(hash) {
  if (!hash) return null;
  try {
    // The node sends base64url — CryptoJS needs the standard alphabet plus padding.
    let cipher = String(hash).replace(/-/g, '+').replace(/_/g, '/');
    while (cipher.length % 4 !== 0) cipher += '=';
    const text = CryptoJS.AES.decrypt(cipher, KEY).toString(CryptoJS.enc.Utf8);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

async function nxApi(path, payload) {
  const url = `${BASE}${path}?q=${encodeURIComponent(seal(payload))}`;
  const res = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0', referer: `${BASE}/`, accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Nxsha ${res.status}`);
  const json = await res.json().catch(() => null);
  const data = unseal(json?._hash);
  if (!data) throw new Error('Nxsha node response unreadable');
  return data;
}

function cleanId(value) {
  const id = String(value || '').replace(/[^\d]/g, '').slice(0, 12);
  return id || '';
}

function media(body) {
  const type = String(body.type || 'movie') === 'tv' ? 'tv' : 'movie';
  const season = Math.min(Math.max(Number(body.season) || 1, 0), 100);
  const episode = Math.min(Math.max(Number(body.episode) || 1, 0), 5000);
  return {
    type,
    id: cleanId(body.id || body.tmdbId),
    imdb_id: String(body.imdb_id || '').slice(0, 20),
    season: String(season || 1),
    episode: String(episode || 1),
  };
}

function qualityTag(label) {
  const text = String(label || '');
  if (/2160|4k|uhd/i.test(text)) return '4K';
  if (/1080/i.test(text)) return '1080p';
  if (/720/i.test(text)) return '720p';
  if (/480|360/i.test(text)) return '480p';
  return '';
}

function sizeTag(label) {
  const match = String(label || '').match(/(\d+(?:\.\d+)?)\s?(GB|MB)/i);
  return match ? `${match[1]} ${match[2].toUpperCase()}` : '';
}

function mapSource(server, src, index) {
  const label = String(src.label || src.quality || '').trim();
  return {
    id: `${server.scraper || server.id}-${index}`,
    provider: server.name || server.scraper || 'Node',
    url: src.url || src.org_uri || '',
    label: label || server.name,
    quality: qualityTag(label),
    size: sizeTag(label),
    type: src.type || '',
  };
}

async function collect(server, meta) {
  try {
    const data = await nxApi('/api/sources', {
      provider: server.scraper || server.id,
      tmdbId: meta.id,
      imdb_id: meta.imdb_id,
      type: meta.type,
      season: meta.season,
      episode: meta.episode,
      method: 'dl',
    });
    const list = Array.isArray(data.sources) ? data.sources.filter(Boolean) : [];
    return list.map((src, i) => mapSource(server, src, i)).filter((s) => s.url);
  } catch {
    return [];
  }
}

export default async function (req) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'downloads');
    const meta = media(body);
    if (!meta.id) return Response.json({ error: 'id required' }, { status: 400 });

    const serverQuery = {
      tmdbId: meta.id,
      imdb_id: meta.imdb_id,
      type: meta.type,
      season: meta.season,
      episode: meta.episode,
      method: 'dl',
    };
    // Node kabhi kabhi pehli call par hi fail hota hai — ek retry
    const serverData = await nxApi('/api/servers', serverQuery).catch(() =>
      nxApi('/api/servers', serverQuery)
    );

    const providers = (Array.isArray(serverData.servers) ? serverData.servers : [])
      .filter((s) => s && s.isDisable !== true && s.enabled !== false && s.dl_support !== false)
      .map((s) => ({
        id: s.id,
        name: s.name || s.scraper || 'Node',
        scraper: s.scraper || '',
        quality: s.quality || 'Auto',
        status: s.status || 'unknown',
        country: s.country || '',
        langs: Array.isArray(s.types) ? s.types : [],
      }));

    if (action === 'providers') {
      return Response.json({ providers });
    }

    // Pull every node's file list in small parallel batches (worker connection cap).
    const items = [];
    for (let i = 0; i < providers.length; i += 4) {
      const batch = providers.slice(i, i + 4);
      const settled = await Promise.allSettled(batch.map((p) => collect(p, meta)));
      settled.forEach((r) => {
        if (r.status === 'fulfilled') items.push(...r.value);
      });
    }

    const seen = new Set();
    const unique = items.filter((item) => {
      if (!item.url || seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    });

    const order = { '4K': 0, '1080p': 1, '720p': 2, '480p': 3, '': 4 };
    unique.sort((a, b) => (order[a.quality] ?? 4) - (order[b.quality] ?? 4));

    const capped = unique.slice(0, 60);

    return Response.json({
      providers,
      items: capped,
      counts: {
        providers: providers.length,
        links: unique.length,
        working: new Set(unique.map((i) => i.provider)).size,
      },
    });
  } catch (error) {
    // Node key rotate ho jaye ya node down ho to page par 500 na dikhe —
    // khali list lautao, frontend backup source try karta hai.
    return Response.json({
      providers: [],
      items: [],
      counts: {},
      degraded: true,
      note: String((error as any)?.message || 'node unavailable').slice(0, 120),
    });
  }
}