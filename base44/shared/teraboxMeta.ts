import { TERA_PROVIDERS, canonicalTeraLink } from './terabox.ts';

// TeraBox share page server IP ko block karta hai, lekin API workers se
// title + size + thumbnail mil jate hain. Yahi ek jagah parse hota hai.

export type TeraMeta = { title: string; size: string; thumbnail: string };

const VIDEO_EXT = /\.(mp4|mkv|avi|mov|webm|flv|m4v|ts|wmv|mpg|mpeg|3gp|m3u8)$/i;

function cleanName(value: unknown): string {
  const name = String(value || '').replace(/\s+/g, ' ').trim();
  if (name.length < 2) return '';
  return name.replace(VIDEO_EXT, '').slice(0, 300);
}

function pickFile(root: any) {
  if (!root) return {};
  if (Array.isArray(root.files) && root.files.length) return root.files[0] || {};
  if (Array.isArray(root.list) && root.list.length) return root.list[0] || {};
  return root;
}

function pickThumb(file: any): string {
  const raw =
    file?.thumbnail ||
    file?.thumbnails?.url3 ||
    file?.thumbnails?.url1 ||
    file?.thumbs?.url3 ||
    file?.thumbs?.url1 ||
    file?.thumb ||
    '';
  const url = String(raw).replace(/\\\//g, '/');
  return /^https:\/\//i.test(url) && url.length < 2000 ? url : '';
}

export function parseTeraMeta(text: string): TeraMeta | null {
  let json: any;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const root = json?.data?.data || json?.data || json;
  const file = pickFile(root);
  const title = cleanName(root?.title || file?.name || file?.server_filename || file?.file_name);
  const thumbnail = pickThumb(file);
  const size = String(file?.sizeFormatted || file?.size_formatted || '').slice(0, 60);
  if (!title && !thumbnail) return null;
  return { title, size, thumbnail };
}

async function fromProvider(source: { url: string; param: string }, link: string, timeout: number) {
  const endpoint = new URL(source.url);
  endpoint.searchParams.set(source.param, canonicalTeraLink(link));
  const res = await fetch(endpoint, {
    signal: AbortSignal.timeout(timeout),
    redirect: 'follow',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new Error(`status ${res.status}`);
  const text = await res.text();
  if (text.length > 800000) throw new Error('too large');
  const meta = parseTeraMeta(text);
  if (!meta) throw new Error('empty');
  return meta;
}

// Pehle 3 providers ek saath — jo sabse pehle sahi data de wahi jeet ta hai
export async function fetchTeraMeta(
  link: string,
  timeout = 12000,
  providers: { url: string; param: string }[] = TERA_PROVIDERS
): Promise<TeraMeta | null> {
  const list = providers && providers.length ? providers : TERA_PROVIDERS;
  const attempts = list.slice(0, 3).map((source) => fromProvider(source, link, timeout));
  try {
    return await Promise.any(attempts);
  } catch {
    return null;
  }
}