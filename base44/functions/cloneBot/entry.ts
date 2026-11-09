import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { tgApi } from '../../shared/telegram.ts';

function mask(token) {
  if (!token) return '';
  const idx = token.indexOf(':');
  if (idx > 0 && token.length - idx > 6) return `${token.slice(0, idx)}:••••••••${token.slice(-4)}`;
  return '••••••••';
}

function newSecret() {
  return crypto.randomUUID().replace(/-/g, '');
}

// Har clone ka apna secret — webhook sirf isi secret wale update ko accept karta hai
async function ensureSecret(base44, clone) {
  if (clone.webhook_secret) return clone.webhook_secret;
  const secret = newSecret();
  await base44.asServiceRole.entities.BotSettings.update(clone.id, { webhook_secret: secret });
  clone.webhook_secret = secret;
  return secret;
}

async function setWebhookFor(token, url, secret) {
  if (!secret) return { ok: false, error: 'webhook secret missing' };
  try {
    await tgApi(token, 'setWebhook', {
      url,
      secret_token: secret,
      allowed_updates: ['message', 'callback_query', 'channel_post', 'edited_channel_post', 'my_chat_member'],
      drop_pending_updates: true,
    });
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// Clone bante waqt main bot ki ye settings copy hoti hain — token/secret kabhi copy nahi hote
const COPY_FIELDS = [
  'unlock_seconds',
  'auto_delete_minutes',
  'ad_links',
  'join_check_required',
  'force_channels',
  'bot_language',
  'welcome_message',
  'referral_rewards',
  'filter_enabled',
  'clean_chat',
  'clean_chat_minutes',
  'channels',
  'shared_index',
  'shortener_enabled',
  'shortener_site',
];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Forbidden' }, { status: 403 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const action = String(body.action || 'list');
    const appUrl = req.headers.get("X-Base44-App-Url") || "";
    const Entity = base44.asServiceRole.entities.BotSettings;

    const mine = async () => {
      const page = await Entity.filter({ owner_email: user.email, singleton: false }, { limit: 20 });
      return page.items;
    };

    const view = (s, own, totals) => ({
      id: s.id,
      public_id: s.public_id || '',
      bot_username: s.bot_username || '',
      token_masked: mask(s.bot_token || ''),
      token_set: !!s.bot_token,
      webhook_set: !!s.webhook_set,
      webhook_url: s.public_id ? `${appUrl}/functions/telegramWebhook?bot=${s.public_id}` : '',
      channels: s.channels || [],
      unlock_seconds: s.unlock_seconds,
      auto_delete_minutes: s.auto_delete_minutes,
      ad_links: s.ad_links || [],
      join_check_required: !!s.join_check_required,
      import_key: s.import_key || '',
      shared_index: s.shared_index !== false,
      own_files: own,
      total_files: totals.files,
      terabox_total: totals.terabox,
    });

    // Har clone ke saath: uski apni files, poore shared database ki files, aur TeraBox titles
    const listPayload = async () => {
      const items = await mine();
      const Files = base44.asServiceRole.entities.FileIndex;
      const own = await Promise.all(items.map((s) => Files.count({ settings_id: s.id }).catch(() => 0)));
      const files = await Files.count({}).catch(() => 0);
      const terabox = await base44.asServiceRole.entities.TeraBoxItem.count({}).catch(() => 0);
      return { clones: items.map((s, i) => view(s, own[i] || 0, { files, terabox })) };
    };

    if (action === 'list') {
      // Purane clone: webhook bina secret ke register tha — panel khulte hi ek baar
      // secret banakar webhook dobara register ho jata hai (forged updates phir reject).
      if (appUrl) {
        for (const c of await mine()) {
          if (!c.bot_token || c.webhook_secret) continue;
          const secret = await ensureSecret(base44, c);
          const res = await setWebhookFor(c.bot_token, `${appUrl}/functions/telegramWebhook?bot=${c.public_id}`, secret);
          await Entity.update(c.id, { webhook_set: res.ok });
        }
      }
      return Response.json({ ok: true, ...(await listPayload()) });
    }

    if (action === 'create') {
      const items = await mine();
      if (items.length >= 5) return Response.json({ error: 'Ek user max 5 clones bana sakta hai.' }, { status: 400 });

      const copied = {};
      if (body.copy_settings !== false) {
        const mainPage = await Entity.filter({ singleton: true }, { limit: 1 });
        const main = mainPage.items[0];
        if (main) {
          for (const field of COPY_FIELDS) {
            if (main[field] !== undefined && main[field] !== null) copied[field] = main[field];
          }
        }
      }

      const s = await Entity.create({
        singleton: false,
        public_id: crypto.randomUUID().slice(0, 8),
        owner_email: user.email,
        bot_token: '',
        bot_username: '',
        channels: [],
        unlock_seconds: 60,
        ad_links: [],
        join_check_required: false,
        auto_delete_minutes: 30,
        welcome_message: '',
        import_key: crypto.randomUUID(),
        webhook_set: false,
        webhook_secret: newSecret(),
        shared_index: true,
        ...copied,
      });
      return Response.json({ ok: true, created_public_id: s.public_id, ...(await listPayload()) });
    }

    const page = await Entity.filter(
      { owner_email: user.email, public_id: String(body.public_id || ''), singleton: false },
      { limit: 1 }
    );
    const clone = page.items[0];
    if (!clone) return Response.json({ error: 'Clone nahi mila' }, { status: 404 });

    if (action === 'delete') {
      if (clone.bot_token) {
        try { await tgApi(clone.bot_token, 'deleteWebhook', {}); } catch (e) {}
      }
      await Entity.delete(clone.id);
      return Response.json({ ok: true, ...(await listPayload()) });
    }

    if (action === 'set_webhook') {
      if (!clone.bot_token) return Response.json({ error: 'Pehle bot token save karo.' }, { status: 400 });
      const url = `${appUrl}/functions/telegramWebhook?bot=${clone.public_id}`;
      const secret = await ensureSecret(base44, clone);
      const res = await setWebhookFor(clone.bot_token, url, secret);
      await Entity.update(clone.id, { webhook_set: res.ok });
      return Response.json({
        ok: true,
        webhook_set: res.ok,
        webhook_error: res.error,
        ...(await listPayload()),
      });
    }

    // Clone bot kis channel me admin hai — panel se ek tap me check
    if (action === 'channel_access') {
      if (!clone.bot_token) return Response.json({ error: 'Pehle bot token save karo.' }, { status: 400 });
      let botId = null;
      try {
        const me = await tgApi(clone.bot_token, 'getMe', {});
        botId = me.id;
      } catch (e) {}
      const channels = clone.channels || [];
      const access = await Promise.all(channels.map(async (c) => {
        const base = { id: String(c.id), title: c.title || String(c.id) };
        if (!botId) return { ...base, ok: false, status: 'token error' };
        try {
          const member = await tgApi(clone.bot_token, 'getChatMember', { chat_id: c.id, user_id: botId });
          const status = String(member.status || '');
          return { ...base, ok: status === 'administrator' || status === 'creator', status };
        } catch (e) {
          return { ...base, ok: false, status: 'not added' };
        }
      }));
      return Response.json({ ok: true, channel_access: access });
    }

    if (action === 'update') {
      const updates = {};
      let webhookInfo = null;
      if (body.token) {
        const token = String(body.token).trim();
        if (!token) return Response.json({ error: 'Token khali hai' }, { status: 400 });
        const me = await tgApi(token, 'getMe', {});
        updates.bot_token = token;
        updates.bot_username = me.username || '';
        const secret = await ensureSecret(base44, clone);
        const res = await setWebhookFor(token, `${appUrl}/functions/telegramWebhook?bot=${clone.public_id}`, secret);
        updates.webhook_set = res.ok;
        webhookInfo = { webhook_set: res.ok, webhook_error: res.error };
      }
      if (body.unlock_seconds !== undefined) updates.unlock_seconds = Math.max(5, Math.min(3600, Number(body.unlock_seconds) || 60));
      if (body.auto_delete_minutes !== undefined) updates.auto_delete_minutes = Math.max(1, Math.min(1440, Number(body.auto_delete_minutes) || 30));
      if (body.ad_links !== undefined) updates.ad_links = (Array.isArray(body.ad_links) ? body.ad_links : []).map(String).filter((l) => l.trim()).slice(0, 5);
      if (body.join_check_required !== undefined) updates.join_check_required = !!body.join_check_required;
      if (body.welcome_message !== undefined) updates.welcome_message = String(body.welcome_message || '').slice(0, 1000);
      if (body.shared_index !== undefined) updates.shared_index = !!body.shared_index;
      if (Object.keys(updates).length) await Entity.update(clone.id, updates);
      return Response.json({ ok: true, ...(webhookInfo || {}), ...(await listPayload()) });
    }

    return Response.json({ ok: true, ...(await listPayload()) });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}