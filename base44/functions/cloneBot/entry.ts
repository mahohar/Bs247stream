import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { tgApi } from '../../shared/telegram.ts';

function mask(token) {
  if (!token) return '';
  const idx = token.indexOf(':');
  if (idx > 0 && token.length - idx > 6) return `${token.slice(0, idx)}:••••••••${token.slice(-4)}`;
  return '••••••••';
}

async function setWebhookFor(token, url) {
  try {
    await tgApi(token, 'setWebhook', {
      url,
      allowed_updates: ['message', 'callback_query', 'channel_post', 'edited_channel_post', 'my_chat_member'],
      drop_pending_updates: true,
    });
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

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

    const view = (s) => ({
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
    });

    if (action === 'list') {
      return Response.json({ ok: true, clones: (await mine()).map(view) });
    }

    if (action === 'create') {
      const items = await mine();
      if (items.length >= 5) return Response.json({ error: 'Ek user max 5 clones bana sakta hai.' }, { status: 400 });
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
      });
      return Response.json({ ok: true, clones: (await mine()).map(view), created_public_id: s.public_id });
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
      return Response.json({ ok: true, clones: (await mine()).map(view) });
    }

    if (action === 'set_webhook') {
      if (!clone.bot_token) return Response.json({ error: 'Pehle bot token save karo.' }, { status: 400 });
      const url = `${appUrl}/functions/telegramWebhook?bot=${clone.public_id}`;
      const res = await setWebhookFor(clone.bot_token, url);
      await Entity.update(clone.id, { webhook_set: res.ok });
      return Response.json({
        ok: true,
        webhook_set: res.ok,
        webhook_error: res.error,
        clones: (await mine()).map(view),
      });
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
        const res = await setWebhookFor(token, `${appUrl}/functions/telegramWebhook?bot=${clone.public_id}`);
        updates.webhook_set = res.ok;
        webhookInfo = { webhook_set: res.ok, webhook_error: res.error };
      }
      if (body.unlock_seconds !== undefined) updates.unlock_seconds = Math.max(5, Math.min(3600, Number(body.unlock_seconds) || 60));
      if (body.auto_delete_minutes !== undefined) updates.auto_delete_minutes = Math.max(1, Math.min(1440, Number(body.auto_delete_minutes) || 30));
      if (body.ad_links !== undefined) updates.ad_links = (Array.isArray(body.ad_links) ? body.ad_links : []).map(String).filter((l) => l.trim()).slice(0, 5);
      if (body.join_check_required !== undefined) updates.join_check_required = !!body.join_check_required;
      if (body.welcome_message !== undefined) updates.welcome_message = String(body.welcome_message || '').slice(0, 1000);
      if (Object.keys(updates).length) await Entity.update(clone.id, updates);
      return Response.json({ ok: true, ...(webhookInfo || {}), clones: (await mine()).map(view) });
    }

    return Response.json({ ok: true, clones: (await mine()).map(view) });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}