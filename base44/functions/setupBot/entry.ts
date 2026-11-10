import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { ensureSettings, tgApi } from '../../shared/telegram.ts';

function maskToken(t) {
  if (!t) return '';
  const idx = t.indexOf(':');
  if (idx > 0 && t.length - idx > 6) {
    return `${t.slice(0, idx)}:••••••••${t.slice(-4)}`;
  }
  return '••••••••';
}

function newSecret() {
  return crypto.randomUUID().replace(/-/g, '');
}

// Telegram har update ke saath yehi secret bhejta hai — webhook isi se authentic hota hai
async function ensureWebhookSecret(base44, settings) {
  if (settings.webhook_secret) return settings.webhook_secret;
  const secret = newSecret();
  await base44.asServiceRole.entities.BotSettings.update(settings.id, { webhook_secret: secret });
  settings.webhook_secret = secret;
  return secret;
}

async function setWebhookFor(token, appUrl, secret) {
  if (!appUrl || !secret) return { webhook_set: false, webhook_error: null };
  try {
    await tgApi(token, 'setWebhook', {
      url: `${appUrl}/functions/telegramWebhook`,
      secret_token: secret,
      allowed_updates: ['message', 'channel_post', 'edited_channel_post', 'my_chat_member'],
      drop_pending_updates: true,
    });
    return { webhook_set: true, webhook_error: null };
  } catch (e) {
    return { webhook_set: false, webhook_error: e.message };
  }
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const settings = await ensureSettings(base44);
    let body = {};
    try { body = await req.json(); } catch (e) {}

    const appUrl = req.headers.get("X-Base44-App-Url") || "";
    let bots = (settings.bots || []).filter((b) => b && b.id && b.token);
    const viewBots = () => bots.map((b) => ({
      id: b.id,
      username: b.username,
      token_masked: maskToken(b.token),
      active: !!settings.bot_token && b.token === settings.bot_token,
    }));

    const current = {
      bot_username: settings.bot_username,
      display_bot_username: settings.display_bot_username || "",
      webhook_set: settings.webhook_set,
      import_key: settings.import_key,
      token_set: !!settings.bot_token,
      channel_id: settings.channel_id,
      channel_username: settings.channel_username,
      channels: settings.channels || [],
      unlock_seconds: settings.unlock_seconds,
      ad_links: settings.ad_links,
      join_check_required: settings.join_check_required,
      force_channels: settings.force_channels || [],
      clean_chat: !!settings.clean_chat,
      clean_chat_minutes: settings.clean_chat_minutes || 60,
      auto_delete_minutes: settings.auto_delete_minutes,
      welcome_message: settings.welcome_message,
      referral_rewards: settings.referral_rewards == null ? 1 : Number(settings.referral_rewards),
      bot_language: settings.bot_language || 'hinglish',
      filter_enabled: settings.filter_enabled !== false,
      web_search_enabled: settings.web_search_enabled !== false,
      admins: settings.admins || [],
      log_channel: settings.log_channel || "",
      shortener_enabled: !!settings.shortener_enabled,
      shortener_site: settings.shortener_site || "",
      shortener_api_set: !!settings.shortener_api,
      app_url: appUrl,
    };

    if (body.add_channel) {
      const id = String(body.add_channel.id || "").trim();
      const title = String(body.add_channel.title || "").trim();
      const username = String(body.add_channel.username || "").trim().replace(/^@/, "");
      let channels = (settings.channels || []).filter((c) => c && c.id);
      if (id && !channels.some((c) => String(c.id) === id)) {
        channels.push({ id, title, username });
        await base44.asServiceRole.entities.BotSettings.update(settings.id, { channels });
      }
      return Response.json({ ok: true, ...current, channels });
    }
    if (body.remove_channel) {
      const channels = (settings.channels || []).filter((c) => c && c.id && String(c.id) !== String(body.remove_channel));
      await base44.asServiceRole.entities.BotSettings.update(settings.id, { channels });
      return Response.json({ ok: true, ...current, channels });
    }

    const upsertBot = (token, me) => {
      const id = String(me.id);
      const existing = bots.find((b) => b.id === id);
      if (existing) {
        existing.token = token;
        existing.username = me.username;
      } else {
        bots.push({ id, token, username: me.username });
      }
      return existing;
    };

    // Add a new bot to the list (activates automatically only if no active bot yet)
    if (body.add_bot) {
      const token = String(body.add_bot.token || '').trim();
      if (!token) return Response.json({ error: 'Token khali hai' }, { status: 400 });
      const me = await tgApi(token, 'getMe', {});
      upsertBot(token, me);
      const noActive = !settings.bot_token || !bots.some((b) => b.token === settings.bot_token);
      let webhook = { webhook_set: false, webhook_error: null };
      const updates = { bots };
      if (noActive) {
        const secret = await ensureWebhookSecret(base44, settings);
        webhook = await setWebhookFor(token, appUrl, secret);
        updates.bot_token = token;
        updates.bot_username = me.username;
        updates.webhook_set = webhook.webhook_set;
      }
      await base44.asServiceRole.entities.BotSettings.update(settings.id, updates);
      return Response.json({
        ok: true, bots: viewBots(), bot_username: me.username, token_set: true,
        webhook_set: webhook.webhook_set, webhook_error: webhook.webhook_error, ...current, token_set: true,
      });
    }

    // Make an existing bot the active one (re-points webhook to it)
    if (body.activate_bot) {
      const bot = bots.find((b) => String(b.id) === String(body.activate_bot));
      if (!bot) return Response.json({ error: 'Bot list me nahi mila' }, { status: 404 });
      const secret = await ensureWebhookSecret(base44, settings);
      const webhook = await setWebhookFor(bot.token, appUrl, secret);
      await base44.asServiceRole.entities.BotSettings.update(settings.id, {
        bot_token: bot.token,
        bot_username: bot.username,
        webhook_set: webhook.webhook_set,
      });
      return Response.json({
        ok: true, bots: viewBots(), bot_username: bot.username, token_set: true,
        webhook_set: webhook.webhook_set, webhook_error: webhook.webhook_error, ...current, token_set: true,
      });
    }

    // Update an existing bot's token
    if (body.update_bot) {
      const bot = bots.find((b) => String(b.id) === String(body.update_bot.id));
      if (!bot) return Response.json({ error: 'Bot list me nahi mila' }, { status: 404 });
      const token = String(body.update_bot.token || '').trim();
      if (!token) return Response.json({ error: 'Token khali hai' }, { status: 400 });
      const wasActive = !!settings.bot_token && bot.token === settings.bot_token;
      const me = await tgApi(token, 'getMe', {});
      bot.token = token;
      bot.username = me.username;
      let webhook = { webhook_set: false, webhook_error: null };
      const updates = { bots };
      if (wasActive) {
        const secret = await ensureWebhookSecret(base44, settings);
        webhook = await setWebhookFor(token, appUrl, secret);
        updates.bot_token = token;
        updates.bot_username = me.username;
        updates.webhook_set = webhook.webhook_set;
      }
      await base44.asServiceRole.entities.BotSettings.update(settings.id, updates);
      return Response.json({
        ok: true, bots: viewBots(), bot_username: me.username, token_set: true,
        webhook_set: webhook.webhook_set, webhook_error: webhook.webhook_error, ...current, token_set: true,
      });
    }

    // Remove a bot from the list
    if (body.remove_bot) {
      const id = String(body.remove_bot);
      const removed = bots.find((b) => b.id === id);
      bots = bots.filter((b) => b.id !== id);
      const wasActive = removed && !!settings.bot_token && removed.token === settings.bot_token;
      const updates = { bots };
      if (removed && settings.display_bot_username && removed.username === settings.display_bot_username) {
        updates.display_bot_username = '';
      }
      if (wasActive) {
        updates.bot_token = '';
        updates.bot_username = '';
        updates.webhook_set = false;
      }
      await base44.asServiceRole.entities.BotSettings.update(settings.id, updates);
      return Response.json({
        ok: true, bots: viewBots(), ...current,
        token_set: wasActive ? false : !!settings.bot_token,
        bot_username: wasActive ? '' : settings.bot_username,
        removed_was_active: !!wasActive,
      });
    }

    // Website par kaunsa bot dikhe — active bot se alag bhi ho sakta hai
    if (body.set_display_bot !== undefined) {
      const id = String(body.set_display_bot || "");
      let username = '';
      if (id) {
        const bot = bots.find((b) => String(b.id) === id);
        if (!bot) return Response.json({ error: 'Bot list me nahi mila' }, { status: 404 });
        username = bot.username || '';
      }
      await base44.asServiceRole.entities.BotSettings.update(settings.id, { display_bot_username: username });
      return Response.json({ ok: true, bots: viewBots(), ...current, display_bot_username: username });
    }

    // Legacy: token = connect & activate this bot
    if (body.token) {
      const token = String(body.token).trim();
      const me = await tgApi(token, 'getMe', {});
      upsertBot(token, me);
      const secret = await ensureWebhookSecret(base44, settings);
      const webhook = await setWebhookFor(token, appUrl, secret);
      await base44.asServiceRole.entities.BotSettings.update(settings.id, {
        bots, bot_token: token, bot_username: me.username, webhook_set: webhook.webhook_set,
      });
      return Response.json({
        ok: true, bots: viewBots(), bot_username: me.username, token_set: true,
        webhook_set: webhook.webhook_set, webhook_error: webhook.webhook_error, ...current, token_set: true,
      });
    }

    // Purane install me webhook bina secret ke register tha — pehli baar panel khulte hi secret
    // banakar webhook dobara register ho jata hai (uske baad forged updates reject hote hain).
    if (settings.bot_token && appUrl && !settings.webhook_secret) {
      const secret = await ensureWebhookSecret(base44, settings);
      const webhook = await setWebhookFor(settings.bot_token, appUrl, secret);
      await base44.asServiceRole.entities.BotSettings.update(settings.id, { webhook_set: webhook.webhook_set });
      current.webhook_set = webhook.webhook_set;
    }

    return Response.json({ ok: true, bots: viewBots(), ...current });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}