import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { storedSecret } from '../../shared/secrets.ts';

// Admin-only smoke test: har cheez jo site ke chalne ke liye zaruri hai, ek nazar me.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user || user.role !== 'admin') return Response.json({ error: 'forbidden' }, { status: 403 });

    const checks: any[] = [];
    const run = async (label: string, fn: () => Promise<string>) => {
      try {
        checks.push({ label, ok: true, detail: await fn() });
      } catch (e: any) {
        checks.push({ label, ok: false, detail: e.message || 'Failed' });
      }
    };

    await run('Site configuration', async () => {
      const page = await base44.asServiceRole.entities.SiteConfig.filter({ singleton: true }, { limit: 1 });
      const cfg = page.items[0];
      if (!cfg) throw new Error('No site configuration saved yet');
      return cfg.tracking_enabled && cfg.gtm_id ? `GTM ${cfg.gtm_id} enabled` : 'Saved';
    });

    await run('Bot settings', async () => {
      const page = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
      const s = page.items[0];
      if (!s) throw new Error('No bot settings saved yet');
      if (!s.bot_username) throw new Error('Bot username missing');
      return `@${s.bot_username} · ${(s.channels || []).length} source channels`;
    });

    await run('Telegram webhook', async () => {
      const page = await base44.asServiceRole.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
      if (!page.items[0]?.webhook_set) throw new Error('Webhook is not set from the setup panel');
      return 'Connected';
    });

    await run('Earn offers', async () => {
      const n = await base44.asServiceRole.entities.EarnOffer.count({ enabled: true });
      if (!n) throw new Error('No earn offer is enabled');
      return `${n} live offer${n > 1 ? 's' : ''}`;
    });

    await run('File index', async () => {
      const n = await base44.asServiceRole.entities.FileIndex.count();
      if (!n) throw new Error('Index is empty');
      return `${n.toLocaleString('en-IN')} files indexed`;
    });

    await run('Browser IDs', async () => {
      const n = await base44.asServiceRole.entities.DeviceUser.count();
      return `${n.toLocaleString('en-IN')} browsers identified`;
    });

    await run('TMDB key', async () => {
      const fromDb = await storedSecret(base44, 'TMDB_API_KEY');
      const fromEnv = process.env.TMDB_API_KEY || '';
      if (!fromEnv && !fromDb) throw new Error('Key missing — set it in Admin > API Keys');
      return fromEnv ? 'Available (server env)' : 'Available (admin panel)';
    });

    await run('Ad banners', async () => {
      const n = await base44.asServiceRole.entities.AdBanner.count({ enabled: true });
      return n ? `${n} banner${n > 1 ? 's' : ''} live` : 'No banner enabled (optional)';
    });

    return Response.json({
      ok: checks.every((c: any) => c.ok),
      checks,
      checked_at: new Date().toISOString(),
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}