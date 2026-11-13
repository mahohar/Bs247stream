import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const DAY_MS = 24 * 60 * 60 * 1000;
// Ek din me itne se zyada naye visitor records nahi banenge — junk writes ka hard cap.
const DAILY_VISIT_CAP = 20000;
// Itne time me heartbeat aaya to visitor "live" maana jata hai
const LIVE_WINDOW_MS = 3 * 60 * 1000;

function dayKey(iso: string) {
  return String(iso || '').slice(0, 10);
}

// Sirf app ke andar ke saaf paths — attacker ka free-text store nahi hota.
function safePath(value: unknown) {
  const path = String(value || '').slice(0, 120);
  return /^\/[A-Za-z0-9\-._~/%?=&]*$/.test(path) ? path : '/';
}

// Public visitor ping + admin-only daily stats
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'stats');

    if (action === 'track') {
      const browserId = String(body.browser_id || '').trim().slice(0, 64);
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(browserId)) {
        return Response.json({ error: 'invalid_browser_id' }, { status: 400 });
      }
      const path = safePath(body.path);
      const now = new Date();
      const day = now.toISOString().slice(0, 10);

      // Ek browser ka ek din me ek hi record — isse daily unique visitors sahi count hote hain
      const page = await base44.asServiceRole.entities.SiteVisit.filter(
        { browser_id: browserId, day },
        { limit: 1 }
      );
      const existing = page.items[0];

      if (!existing) {
        // Daily cap: fake browser_ids se database ko unbounded bharna band.
        const todayCount = await base44.asServiceRole.entities.SiteVisit
          .count({ day })
          .catch(() => 0);
        if (Number(todayCount) >= DAILY_VISIT_CAP) return Response.json({ ok: true, capped: true });

        await base44.asServiceRole.entities.SiteVisit.create({
          browser_id: browserId,
          day,
          path,
          first_seen: now.toISOString(),
          last_seen: now.toISOString(),
        });
      } else {
        // Heartbeat: har ~50s par last_seen refresh hota hai, isliye "live now" sahi count hota hai
        const last = existing.last_seen ? new Date(existing.last_seen).getTime() : 0;
        if (now.getTime() - last > 50 * 1000) {
          await base44.asServiceRole.entities.SiteVisit.update(existing.id, {
            path,
            day,
            last_seen: now.toISOString(),
          });
        }
      }
      return Response.json({ ok: true });
    }

    // Live count public hai — sirf ek number, koi personal data nahi
    if (action === 'live') {
      const since = new Date(Date.now() - LIVE_WINDOW_MS).toISOString();
      const live = await base44.asServiceRole.entities.SiteVisit.count({ last_seen: { $gte: since } }).catch(() => 0);
      return Response.json({ ok: true, live: Number(live) || 0, window_seconds: LIVE_WINDOW_MS / 1000 });
    }

    if (action !== 'stats') return Response.json({ error: 'unknown_action' }, { status: 400 });

    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const days = Math.min(90, Math.max(7, Number(body.days) || 30));
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    start.setUTCDate(start.getUTCDate() - (days - 1));
    const cutoff = start.toISOString();

    const safe = (p: Promise<any>) => p.catch(() => null);

    const [visitRows, browserRows, unlockRows, referralRows] = await Promise.all([
      safe(
        base44.asServiceRole.entities.SiteVisit.aggregate({
          query: { created_date: { $gte: cutoff } },
          dateBucket: { field: 'created_date', unit: 'day' },
        })
      ),
      safe(
        base44.asServiceRole.entities.SiteVisit.aggregate({
          groupBy: 'browser_id',
          query: { created_date: { $gte: cutoff } },
        })
      ),
      safe(
        base44.asServiceRole.entities.UnlockRequest.aggregate({
          query: { created_date: { $gte: cutoff } },
          groupBy: 'unlocked',
          dateBucket: { field: 'created_date', unit: 'day' },
        })
      ),
      safe(
        base44.asServiceRole.entities.AppReferral.aggregate({
          query: { created_date: { $gte: cutoff } },
          groupBy: 'status',
          dateBucket: { field: 'created_date', unit: 'day' },
        })
      ),
    ]);

    const buckets = new Map<string, any>();
    for (let i = 0; i < days; i++) {
      const key = new Date(start.getTime() + i * DAY_MS).toISOString().slice(0, 10);
      buckets.set(key, {
        day: key,
        visitors: 0,
        attempts: 0,
        unlocked: 0,
        invited: 0,
        completed: 0,
      });
    }

    for (const row of visitRows?.rows || []) {
      const b = buckets.get(dayKey(row.created_date));
      if (b) b.visitors += Number(row.count) || 0;
    }
    for (const row of unlockRows?.rows || []) {
      const b = buckets.get(dayKey(row.created_date));
      if (!b) continue;
      if (row.unlocked === true) b.unlocked += Number(row.count) || 0;
      else b.attempts += Number(row.count) || 0;
    }
    for (const row of referralRows?.rows || []) {
      const b = buckets.get(dayKey(row.created_date));
      if (!b) continue;
      if (row.status === 'completed') b.completed += Number(row.count) || 0;
      else b.invited += Number(row.count) || 0;
    }

    const series = Array.from(buckets.values()).map((b) => {
      const unlockTotal = b.attempts + b.unlocked;
      const refTotal = b.invited + b.completed;
      return {
        day: b.day,
        visitors: b.visitors,
        attempts: b.attempts,
        unlocked: b.unlocked,
        unlock_rate: unlockTotal ? Math.round((b.unlocked / unlockTotal) * 100) : 0,
        invited: b.invited,
        completed: b.completed,
        referral_rate: refTotal ? Math.round((b.completed / refTotal) * 100) : 0,
      };
    });

    const sum = (key: string) => series.reduce((acc, r: any) => acc + (r[key] || 0), 0);
    const attempts = sum('attempts');
    const unlocked = sum('unlocked');
    const invited = sum('invited');
    const completed = sum('completed');

    return Response.json({
      ok: true,
      days,
      series,
      totals: {
        visits: sum('visitors'),
        visitors_unique: (browserRows?.rows || []).length,
        visitors_truncated: !!browserRows?.truncated,
        unlock_attempts: attempts,
        unlock_done: unlocked,
        unlock_rate: attempts + unlocked ? Math.round((unlocked / (attempts + unlocked)) * 100) : 0,
        referrals_invited: invited,
        referrals_completed: completed,
        referral_rate: invited + completed ? Math.round((completed / (invited + completed)) * 100) : 0,
      },
      generated_at: new Date().toISOString(),
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}