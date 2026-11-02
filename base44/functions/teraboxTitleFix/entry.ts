import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { TERA_PROVIDERS, parseShareLink } from '../../shared/terabox.ts';

// Purane imported items me title link ka share-code pada hua hai — asli file name yahan se aata hai
const CODE_TITLE = /^[A-Za-z0-9_-]{16,40}$/;
const BATCH = 400;
const CONCURRENCY = 8;
const MAX_TRIES = 3;
const DEADLINE_MS = 50000;

function cleanName(value) {
  const name = String(value || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return '';
  return name.replace(/\.(mp4|mkv|avi|mov|webm|flv|m4v|ts|wmv|mpg|mpeg|3gp|m3u8)$/i, '').slice(0, 300);
}

const PAGE_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// Sabse bharosemand tarika: share page ka og:title (provider par depend nahi)
async function titleFromPage(link) {
  let response;
  try {
    response = await fetch(link, {
      signal: AbortSignal.timeout(10000),
      redirect: 'follow',
      headers: { 'User-Agent': PAGE_UA, 'Accept-Language': 'en-US,en;q=0.9' },
    });
  } catch (error) {
    return { retry: true, code: error.name };
  }
  if (!response.ok) return { retry: true, code: String(response.status) };
  const html = await response.text().catch(() => '');
  if (!html || html.length > 900000) return { retry: true, code: 'page' };
  const og = (html.match(/<meta[^>]+(?:property|name)=["']og:title["'][^>]+content=["']([^"']+)["']/i) || [])[1] || '';
  const tag = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || '';
  const raw = og || tag.replace(/\s*-\s*(Share Files.*|Shared via.*|TeraBox.*)$/i, '');
  const name = cleanName(raw.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"'));
  if (name) return { name };
  // TeraBox hamesha "need verify" bhej raha hai = app server ka IP blocked hai
  if (/need verify/i.test(html) || html.length < 400) return { retry: true, code: 'blocked' };
  return { code: 'nomatch' };
}

// Sirf title chahiye — isliye seedha JSON padhte hain (playable link zaroori nahi).
// Server error / timeout = "retry" (link kharab nahi hai, provider busy hai).
async function titleFor(link) {
  const page = await titleFromPage(link);
  if (page.name || page.code === 'page') return page;
  // page fail hua to API se ek aur try (size bhi mil jata hai)
  const source = TERA_PROVIDERS[0];
  const endpoint = new URL(source.url);
  endpoint.searchParams.set(source.param, link);
  let response;
  try {
    response = await fetch(endpoint, { signal: AbortSignal.timeout(9000), redirect: 'follow', headers: { Accept: 'application/json' } });
  } catch (error) {
    return { retry: true, code: page.code || error.name };
  }
  if (!response.ok) return { retry: response.status >= 500 || response.status === 429, code: page.code || String(response.status) };
  try {
    const json = await response.json();
    const root = json?.data?.data || json?.data || json;
    const file = (Array.isArray(root?.files) ? root.files[0] : null) || root || {};
    const name = cleanName(root?.title || file.name || file.server_filename || file.file_name || '');
    if (!name || CODE_TITLE.test(name)) return {};
    return { name, size: String(file.sizeFormatted || file.size_formatted || '') };
  } catch {
    return { retry: true };
  }
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });


    const Jobs = base44.asServiceRole.entities.TitleFixJob;
    const found = await Jobs.filter({ singleton: true }, { limit: 1 });
    let job = found.items[0];
    if (!job) job = await Jobs.create({ singleton: true, running: false, fixed: 0, failed: 0, scanned: 0 });

    const counters = { fixed: job.fixed || 0, failed: job.failed || 0, scanned: job.scanned || 0 };
    if (!job.running) return Response.json({ ok: true, running: false, ...counters });

    const Items = base44.asServiceRole.entities.TeraBoxItem;
    const page = await Items.filter(
      { title_real: { $ne: true }, title_failed: { $ne: true }, title_tries: { $lt: MAX_TRIES } },
      { sort: 'created_date', limit: BATCH }
    );
    const items = page.items || [];

    if (!items.length) {
      await Jobs.update(job.id, { running: false, last_run: new Date().toISOString(), last_error: '' });
      return Response.json({ ok: true, running: false, done: true, ...counters });
    }

    const startedAt = Date.now();
    const updates = [];
    let fixed = 0;
    let failed = 0;
    let retried = 0;
    let cursor = 0;
    let blocked = 0;
    const codes = {};

    const worker = async () => {
      while (cursor < items.length && Date.now() - startedAt < DEADLINE_MS) {
        const item = items[cursor];
        cursor += 1;
        const current = String(item.title || '').trim();
        if (current && !CODE_TITLE.test(current)) {
          updates.push({ id: item.id, title_real: true });
          continue;
        }
        const link = parseShareLink(item.link);
        const found = link ? await titleFor(link) : {};
        if (found.name) {
          updates.push({
            id: item.id,
            title: found.name,
            search_key: found.name.toLowerCase(),
            size: (found.size || item.size || '').slice(0, 50),
            title_real: true,
            title_failed: false,
          });
          fixed += 1;
        } else {
          // provider busy/limit ho sakta hai — do try ke baad hi fail maano
          const key = found.code || 'empty';
          codes[key] = (codes[key] || 0) + 1;
          if (key === 'blocked') blocked += 1;
          const tries = Number(item.title_tries || 0) + 1;
          const giveUp = tries >= MAX_TRIES;
          updates.push({ id: item.id, title_tries: tries, ...(giveUp ? { title_failed: true } : {}) });
          if (giveUp) failed += 1;
          else retried += 1;
        }
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => worker()));
    if (updates.length) await Items.bulkUpdate(updates);

    // Ek run me kuch bhi fix na ho = server IP block / provider down — job rok do,
    // warna poora data bewajah "fail" mark ho jayega
    if (fixed === 0 && updates.length >= 10) {
      await Jobs.update(job.id, {
        running: false,
        last_run: new Date().toISOString(),
        last_error: 'TeraBox app server ka IP block kar raha hai ("need verify"). Admin panel me "Fast repair (browser se)" chalao.',
      });
      return Response.json({ ok: true, running: false, blocked, ...counters });
    }

    const next = {
      fixed: counters.fixed + fixed,
      failed: counters.failed + failed,
      scanned: counters.scanned + updates.length,
      last_run: new Date().toISOString(),
      last_error: '',
    };
    await Jobs.update(job.id, next);
    return Response.json({ ok: true, running: true, retried, codes, ...next });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}