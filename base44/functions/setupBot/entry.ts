import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { ensureSettings, tgApi } from '../../shared/telegram.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const settings = await ensureSettings(base44);
    let body = {};
    try { body = await req.json(); } catch (e) {}

    const current = {
      bot_username: settings.bot_username,
      webhook_set: settings.webhook_set,
      import_key: settings.import_key,
      token_set: !!settings.bot_token,
      channel_id: settings.channel_id,
      channel_username: settings.channel_username,
      channels: settings.channels || [],
      unlock_seconds: settings.unlock_seconds,
      ad_links: settings.ad_links,
      join_check_required: settings.join_check_required,
      auto_delete_minutes: settings.auto_delete_minutes,
      welcome_message: settings.welcome_message,
      app_url: req.headers.get("X-Base44-App-Url") || "",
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

    if (!body.token) {
      return Response.json({ ok: true, ...current });
    }

    const me = await tgApi(body.token, 'getMe', {});
    let webhookSet = false;
    let webhookError = null;
    if (current.app_url) {
      try {
        await tgApi(body.token, 'setWebhook', {
          url: `${current.app_url}/functions/telegramWebhook`,
          allowed_updates: ['message', 'channel_post', 'edited_channel_post', 'my_chat_member'],
          drop_pending_updates: true,
        });
        webhookSet = true;
      } catch (e) {
        webhookError = e.message;
      }
    }
    await base44.asServiceRole.entities.BotSettings.update(settings.id, {
      bot_token: body.token,
      bot_username: me.username,
      webhook_set: webhookSet,
      ...(body.channel_username !== undefined ? { channel_username: body.channel_username } : {}),
      ...(body.channel_id !== undefined ? { channel_id: body.channel_id } : {}),
    });
    return Response.json({
      ok: true,
      bot_username: me.username,
      webhook_set: webhookSet,
      webhook_error: webhookError,
      app_url: current.app_url,
      import_key: settings.import_key,
      token_set: true,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}