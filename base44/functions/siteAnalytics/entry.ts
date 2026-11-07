import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Public visitor ping + admin-only aggregated stats (last 30 days)
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'stats');

    if (action === 'track') {
      const browserId = String(body.browser_id || '').trim().slice(0, 80);
      if (browserId.length < 8) return Response.json({ error: 'invalid_browser_id' }, { status: 400 });
      const path = String(body.path || '/').slice(0, 120);
      const now = new Date().toISOString();

      const page = await base44.asServiceRole.entities.SiteVisit.filter({ browser_id: browserId }, { limit: 1 });
      const existing = page.items[0];
      if (!existing) {
        await base44.asServiceRole.entities.SiteVisit.create({
          browser_id: browserId,
          path,
          first_seen: now,
          last_seen: now,
        });
      } else {
        const last = existing.last_seen ? new Date(existing.last_seen).getTime() : 0;
        if (Date.now() - last > 60 * 60 * 1000) {
          await base44.asServiceRole.entities.SiteVisit.update(existing.id, { path, last_seen: now });
        }
      }
      return Response.json({ ok: true });
    }

    if (action !== 'stats') return Response.json({ error: 'unknown_action' }, { status: 400 });

    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const [visitors, unlocks, referrals, completed] = await Promise.all([
      base44.asServiceRole.entities.SiteVisit.count({ last_seen: { $gte: cutoff } }),
      base44.asServiceRole.entities.UnlockRequest.count({ unlocked: true, created_date: { $gte: cutoff } }),
      base44.asServiceRole.entities.AppReferral.count({ created_date: { $gte: cutoff } }),
      base44.asServiceRole.entities.AppReferral.count({ status: 'completed', created_date: { $gte: cutoff } }),
    ]);

    const rate = referrals > 0 ? Math.round((completed / referrals) * 100) : 0;

    return Response.json({
      ok: true,
      period_days: 30,
      visitors,
      unlocks,
      referrals,
      completed,
      rate,
      generated_at: new Date().toISOString(),
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}