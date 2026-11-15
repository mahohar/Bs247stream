import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// User report -> Telegram + SupportTicket record.
// Public endpoint (site par koi login nahi), isliye input bounded aur rate-limited hai.
const CATEGORIES = new Set(['playback', 'unlock', 'bot', 'account', 'other']);
const MAX_PER_HOUR = 5;
const MAX_MESSAGE = 2000;

function esc(v: unknown) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function safePath(v: unknown) {
  const p = String(v || '/').slice(0, 120);
  return /^\/[A-Za-z0-9\-._~/%?=&]*$/.test(p) ? p : '/';
}

async function tg(token: string, method: string, payload: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(`${method}: ${data.description || 'failed'}`);
  return data.result;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));

    const category = String(body.category || '').trim();
    const message = String(body.message || '').trim().slice(0, MAX_MESSAGE);
    const contact = String(body.contact || '').trim().slice(0, 140);
    const rawDevice = String(body.device_id || '').trim().slice(0, 64);
    const deviceId = /^[A-Za-z0-9_-]{8,64}$/.test(rawDevice) ? rawDevice : '';
    const pagePath = safePath(body.page_path);
    const shot = String(body.screenshot_uri || '').trim().slice(0, 400);

    if (!CATEGORIES.has(category)) return Response.json({ error: 'invalid_category' }, { status: 400 });
    if (message.length < 10) return Response.json({ error: 'message_too_short' }, { status: 400 });
    if (shot && !/^private\//.test(shot)) return Response.json({ error: 'invalid_file' }, { status: 400 });

    if (deviceId) {
      const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
      const recent = await base44.asServiceRole.entities.SupportTicket
        .count({ device_id: deviceId, created_date: { $gte: since } })
        .catch(() => 0);
      if (Number(recent) >= MAX_PER_HOUR) {
        return Response.json({ error: 'rate_limited' }, { status: 429 });
      }
    }

    // Screenshot private storage me hai — Telegram ko bhejne ke liye short signed link
    let shotUrl = '';
    if (shot) {
      const signed = await base44.asServiceRole.integrations.Core
        .CreateFileSignedUrl({ file_uri: shot, expires_in: 3600 })
        .catch(() => null);
      shotUrl = signed?.signed_url || '';
    }

    const page = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
    const settings: any = page.items[0] || null;
    const token = String(settings?.bot_token || '').trim();
    const target = String(settings?.log_channel || '').trim()
      || String(((settings?.admins || []) as unknown[])[0] || '').trim();

    let sent = false;
    let detail = 'telegram_not_configured';

    if (token && target) {
      const text = [
        '<b>New support report</b>',
        '',
        `<b>Type:</b> ${esc(category)}`,
        `<b>Page:</b> ${esc(pagePath)}`,
        `<b>Contact:</b> ${esc(contact || 'not given')}`,
        `<b>Browser:</b> ${esc(deviceId || 'unknown')}`,
        '',
        esc(message),
      ].join('\n');
      try {
        await tg(token, 'sendMessage', {
          chat_id: target,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        });
        sent = true;
        detail = 'sent';
        if (shotUrl) {
          try {
            await tg(token, 'sendPhoto', {
              chat_id: target,
              photo: shotUrl,
              caption: `Screenshot · ${category} · ${pagePath}`.slice(0, 1000),
            });
          } catch (e: any) {
            detail = `message_sent_photo_failed: ${String(e?.message || e).slice(0, 120)}`;
          }
        }
      } catch (e: any) {
        detail = String(e?.message || e).slice(0, 160);
      }
    }

    const ticket = await base44.asServiceRole.entities.SupportTicket.create({
      category,
      message,
      contact,
      page_path: pagePath,
      device_id: deviceId,
      screenshot_uri: shot,
      status: 'new',
      telegram_sent: sent,
      telegram_detail: detail,
    });

    return Response.json({ ok: true, id: ticket.id, delivered: sent });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}