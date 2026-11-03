import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getBridgeConfig, bridgeHealth, normalizeUrl } from '../../shared/bridge.ts';
import { filebotConfigured, filebotCheck } from '../../shared/filebot.ts';
import { getSettings } from '../../shared/telegram.ts';

function publicConfig(cfg) {
  if (!cfg) return {
    configured: false, bridge_url: "", key_set: false, enabled: false,
    last_status: "", last_checked_at: "", last_error: "",
    filebot_configured: false, filebot_url: "", filebot_token_set: false, filebot_username: "",
    filebot_status: "", filebot_checked_at: "", filebot_error: "", filebot_channels: [],
  };
  return {
    configured: !!(cfg.bridge_url && cfg.bridge_key),
    bridge_url: cfg.bridge_url || "",
    key_set: !!cfg.bridge_key,
    enabled: cfg.enabled !== false,
    last_status: cfg.last_status || "",
    last_checked_at: cfg.last_checked_at || "",
    last_error: cfg.last_error || "",
    filebot_configured: filebotConfigured(cfg),
    filebot_url: cfg.filebot_url || "",
    filebot_token_set: !!cfg.filebot_token,
    filebot_username: cfg.filebot_username || "",
    filebot_status: cfg.filebot_status || "",
    filebot_checked_at: cfg.filebot_checked_at || "",
    filebot_error: cfg.filebot_error || "",
    filebot_channels: cfg.filebot_channels || [],
  };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'get');
    let cfg = await getBridgeConfig(base44);

    if (action === 'get') return Response.json(publicConfig(cfg));

    if (action === 'save') {
      const url = normalizeUrl(body.bridge_url);
      if (!url) return Response.json({ error: 'bridge_url_invalid' }, { status: 400 });
      const key = String(body.bridge_key || '').trim();
      const data = {
        singleton: true,
        bridge_url: url,
        enabled: body.enabled === false ? false : true,
        last_status: '',
        last_checked_at: '',
        last_error: '',
      };
      if (key) data.bridge_key = key;
      if (cfg) {
        cfg = await base44.asServiceRole.entities.BridgeConfig.update(cfg.id, data);
      } else {
        if (!key) return Response.json({ error: 'bridge_key_required' }, { status: 400 });
        cfg = await base44.asServiceRole.entities.BridgeConfig.create({ ...data, bridge_key: key });
      }
      if (!cfg.bridge_key) return Response.json({ error: 'bridge_key_required' }, { status: 400 });
      return Response.json(publicConfig(cfg));
    }

    if (action === 'test') {
      if (!cfg || !cfg.bridge_url || !cfg.bridge_key) {
        return Response.json({ error: 'not_configured' }, { status: 400 });
      }
      try {
        const health = await bridgeHealth(cfg);
        cfg = await base44.asServiceRole.entities.BridgeConfig.update(cfg.id, {
          last_status: 'ok',
          last_checked_at: new Date().toISOString(),
          last_error: '',
        });
        return Response.json({ ...publicConfig(cfg), ok: true, account: String(health.account || '') });
      } catch (e) {
        const message = String(e.message || 'Bridge unreachable').slice(0, 300);
        cfg = await base44.asServiceRole.entities.BridgeConfig.update(cfg.id, {
          last_status: 'error',
          last_checked_at: new Date().toISOString(),
          last_error: message,
        });
        return Response.json({ ...publicConfig(cfg), ok: false, error: message });
      }
    }

    if (action === 'filebot_save') {
      const url = normalizeUrl(body.filebot_url);
      if (!url) return Response.json({ error: 'filebot_url_invalid' }, { status: 400 });
      const token = String(body.filebot_token || '').trim();
      const data = {
        singleton: true,
        filebot_url: url,
        filebot_status: '',
        filebot_checked_at: '',
        filebot_error: '',
        filebot_channels: [],
      };
      if (token) data.filebot_token = token;
      if (cfg) {
        cfg = await base44.asServiceRole.entities.BridgeConfig.update(cfg.id, data);
      } else {
        if (!token) return Response.json({ error: 'filebot_token_required' }, { status: 400 });
        cfg = await base44.asServiceRole.entities.BridgeConfig.create({ ...data, filebot_token: token });
      }
      if (!cfg.filebot_token) return Response.json({ error: 'filebot_token_required' }, { status: 400 });
      return Response.json(publicConfig(cfg));
    }

    if (action === 'filebot_test') {
      if (!cfg || !cfg.filebot_url || !cfg.filebot_token) {
        return Response.json({ error: 'not_configured' }, { status: 400 });
      }
      const settings = await getSettings(base44).catch(() => null);
      const chatIds = [];
      if (settings && settings.channel_id) chatIds.push(settings.channel_id);
      for (const ch of (settings && settings.channels) || []) {
        if (ch && ch.id) chatIds.push(ch.id);
      }
      const result = await filebotCheck(cfg, chatIds);
      cfg = await base44.asServiceRole.entities.BridgeConfig.update(cfg.id, {
        filebot_status: result.stream ? 'ok' : 'error',
        filebot_checked_at: new Date().toISOString(),
        filebot_error: result.error || '',
        filebot_username: result.account || '',
        filebot_channels: result.channels,
      });
      return Response.json({ ...publicConfig(cfg), ok: result.stream, error: result.error || '' });
    }

    if (action === 'filebot_clear') {
      if (!cfg) return Response.json(publicConfig(null));
      cfg = await base44.asServiceRole.entities.BridgeConfig.update(cfg.id, {
        filebot_url: '',
        filebot_token: '',
        filebot_username: '',
        filebot_status: '',
        filebot_checked_at: '',
        filebot_error: '',
        filebot_channels: [],
      });
      return Response.json(publicConfig(cfg));
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}