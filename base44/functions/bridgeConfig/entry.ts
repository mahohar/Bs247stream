import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getBridgeConfig, bridgeHealth, normalizeUrl } from '../../shared/bridge.ts';

function publicConfig(cfg) {
  if (!cfg) return { configured: false, bridge_url: "", key_set: false, enabled: false, last_status: "", last_checked_at: "", last_error: "" };
  return {
    configured: !!(cfg.bridge_url && cfg.bridge_key),
    bridge_url: cfg.bridge_url || "",
    key_set: !!cfg.bridge_key,
    enabled: cfg.enabled !== false,
    last_status: cfg.last_status || "",
    last_checked_at: cfg.last_checked_at || "",
    last_error: cfg.last_error || "",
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

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}