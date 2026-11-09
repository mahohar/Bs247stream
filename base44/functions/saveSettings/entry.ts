import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';

function isMask(value) {
  return /^[•*]+$/.test(String(value || "")) || /^••/.test(String(value || ""));
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const settings = await getSettings(base44);
    if (!settings) return Response.json({ error: 'Bot setup pehle karo (Admin > Setup)' }, { status: 400 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const update = {};
    if (body.unlock_seconds !== undefined) update.unlock_seconds = Math.max(5, Math.min(3600, Number(body.unlock_seconds) || 60));
    if (body.auto_delete_minutes !== undefined) update.auto_delete_minutes = Math.max(0, Math.min(1440, Number(body.auto_delete_minutes) || 0));
    if (body.ad_links !== undefined) update.ad_links = (Array.isArray(body.ad_links) ? body.ad_links : []).map(String).filter((l) => l.trim()).slice(0, 5);
    if (body.join_check_required !== undefined) update.join_check_required = !!body.join_check_required;
    if (body.channel_id !== undefined) update.channel_id = String(body.channel_id || "");
    if (body.channel_username !== undefined) update.channel_username = String(body.channel_username || "").replace(/^@/, "");
    if (body.welcome_message !== undefined) update.welcome_message = String(body.welcome_message || "").slice(0, 1000);
    if (body.referral_rewards !== undefined) {
      update.referral_rewards = Math.max(1, Math.min(50, Number(body.referral_rewards) || 1));
    }
    if (body.bot_language !== undefined) {
      const lang = String(body.bot_language || 'hinglish').toLowerCase();
      update.bot_language = ['hinglish', 'english', 'hindi'].includes(lang) ? lang : 'hinglish';
    }
    if (body.force_channels !== undefined) {
      update.force_channels = (Array.isArray(body.force_channels) ? body.force_channels : [])
        .map((c) => ({
          title: String((c && c.title) || "").trim().slice(0, 60),
          chat_id: String((c && c.chat_id) || "").trim().slice(0, 80),
          link: String((c && c.link) || "").trim().slice(0, 300),
        }))
        .filter((c) => c.link || c.chat_id)
        .slice(0, 5);
      if (update.force_channels.length) update.join_check_required = true;
    }
    if (body.clean_chat !== undefined) update.clean_chat = !!body.clean_chat;
    if (body.clean_chat_minutes !== undefined) {
      update.clean_chat_minutes = Math.max(1, Math.min(1440, Number(body.clean_chat_minutes) || 60));
    }

    if (body.filter_enabled !== undefined) update.filter_enabled = !!body.filter_enabled;
    if (body.web_search_enabled !== undefined) update.web_search_enabled = !!body.web_search_enabled;
    if (body.admins !== undefined) {
      const list = Array.isArray(body.admins) ? body.admins : String(body.admins || "").split(/[\s,]+/);
      update.admins = Array.from(new Set(
        list.map((v) => String(v).replace(/[^0-9]/g, "")).filter((v) => v.length >= 5)
      )).slice(0, 20);
    }
    if (body.log_channel !== undefined) update.log_channel = String(body.log_channel || "").trim().slice(0, 100);
    if (body.shortener_enabled !== undefined) update.shortener_enabled = !!body.shortener_enabled;
    if (body.shortener_site !== undefined) {
      const site = String(body.shortener_site || "").trim().replace(/\/+$/, "");
      if (site && !/^https?:\/\//i.test(site)) {
        return Response.json({ error: 'Shortener site https:// se start honi chahiye' }, { status: 400 });
      }
      update.shortener_site = site.slice(0, 300);
    }
    if (body.shortener_api !== undefined && !isMask(body.shortener_api)) {
      update.shortener_api = String(body.shortener_api || "").trim().slice(0, 200);
    }

    if (Object.keys(update).length) {
      await base44.asServiceRole.entities.BotSettings.update(settings.id, update);
    }
    return Response.json({
      ok: true,
      shortener_api_set: update.shortener_api !== undefined ? !!update.shortener_api : !!settings.shortener_api,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}