import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const MAX_LINKS = 15;
const CONCURRENCY = 5;
const MAX_HTML = 400000;
const TIMEOUT_MS = 9000;

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

function pickMeta(html, keys) {
  for (const key of keys) {
    const patterns = [
      new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*?content=["']([^"']+)["']`, 'i'),
      new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*?(?:property|name)=["']${key}["']`, 'i'),
    ];
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) return decodeEntities(match[1]).trim();
    }
  }
  return '';
}

const JUNK_TITLE =
  /(can.?t find the page|page not found|not found|error 404|\b404\b|free cloud storage|cloud storage|online storage|分享的文件|文件列表)/i;

function cleanTitle(value) {
  let title = decodeEntities(value).replace(/\s+/g, ' ').trim();
  title = title.replace(/\s*[-|–]\s*(1024\s*)?tera\s*box.*$/i, '').trim();
  title = title.replace(/^(1024\s*)?tera\s*box\s*[-|:]\s*/i, '').trim();
  if (!title || title.length < 2) return '';
  if (/^(1024\s*)?tera\s*box$/i.test(title)) return '';
  if (JUNK_TITLE.test(title)) return '';
  return title.slice(0, 300);
}

function jsonTitle(html) {
  const patterns = [
    /"server_filename"\s*:\s*"([^"]+)"/i,
    /"filename"\s*:\s*"([^"]+)"/i,
    /"file_name"\s*:\s*"([^"]+)"/i,
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match) {
      const title = cleanTitle(match[1].replace(/\\\//g, '/'));
      if (title) return title;
    }
  }
  return '';
}

function pageTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? cleanTitle(decodeEntities(match[1])) : '';
}

function guessThumbnail(html) {
  const og = pickMeta(html, ['og:image', 'og:image:url', 'twitter:image', 'twitter:image:src']);
  if (/^https?:\/\//i.test(og)) return og;
  const fromJson = html.match(/"(?:thumbnails?|thumbs?)"\s*:\s*\{[^}]*?"url\d?"\s*:\s*"(https:[^"]+)"/i);
  if (fromJson && /^https?:\/\//i.test(fromJson[1])) return fromJson[1].replace(/\\\//g, '/');
  const rawImage = html.match(/"(?:og_image|cover|poster)"\s*:\s*"(https:[^"]+)"/i);
  if (rawImage && /^https?:\/\//i.test(rawImage[1])) return rawImage[1].replace(/\\\//g, '/');
  return '';
}

async function fetchMeta(link) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(link, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        accept: 'text/html,application/xhtml+xml',
        'accept-language': 'en-US,en;q=0.9',
      },
    });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, MAX_HTML);
    const title =
      cleanTitle(pickMeta(html, ['og:title', 'twitter:title'])) || pageTitle(html) || jsonTitle(html);
    const thumbnail_url = guessThumbnail(html);
    if (!title && !thumbnail_url) return null;
    return { link, title, thumbnail_url };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const links = (Array.isArray(body.links) ? body.links : [])
      .filter((link) => typeof link === 'string' && /^https?:\/\//i.test(link.trim()))
      .slice(0, MAX_LINKS);

    if (!links.length) return Response.json({ items: [] });

    const items = [];
    for (let i = 0; i < links.length; i += CONCURRENCY) {
      const chunk = links.slice(i, i + CONCURRENCY);
      const results = await Promise.all(chunk.map((link) => fetchMeta(link.trim())));
      results.forEach((result) => {
        if (result) items.push(result);
      });
    }

    return Response.json({ items, checked: links.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}