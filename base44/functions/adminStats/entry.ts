import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const [fileCount, userCount, searchCount, unlockCount, deliveredCount, recentSearches] = await Promise.all([
      base44.asServiceRole.entities.FileIndex.count({}),
      base44.asServiceRole.entities.BotUser.count({}),
      base44.asServiceRole.entities.SearchStat.count({}),
      base44.asServiceRole.entities.UnlockRequest.count({ unlocked: true }),
      base44.asServiceRole.entities.UnlockRequest.count({ delivered: true }),
      base44.asServiceRole.entities.SearchStat.list({ sort: '-created_date', limit: 300 }),
    ]);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayIso = startOfDay.toISOString();
    const weekIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [searchesToday, searchesWeek, usersToday] = await Promise.all([
      base44.asServiceRole.entities.SearchStat.count({ created_date: { $gte: todayIso } }),
      base44.asServiceRole.entities.SearchStat.count({ created_date: { $gte: weekIso } }),
      base44.asServiceRole.entities.BotUser.count({ last_seen: { $gte: todayIso } }),
    ]);

    const items = recentSearches.items || [];
    const byDay = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      byDay[d.toISOString().slice(0, 10)] = 0;
    }
    const byQuery = {};
    for (const s of items) {
      const day = String(s.created_date || "").slice(0, 10);
      if (day in byDay) byDay[day] += 1;
      const q = String(s.query || "").toLowerCase().trim().slice(0, 40);
      if (q) byQuery[q] = (byQuery[q] || 0) + 1;
    }
    const chart = Object.entries(byDay).map(([day, count]) => ({ day: day.slice(5), searches: count }));
    const top = Object.entries(byQuery).sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([query, count]) => ({ query, count }));

    return Response.json({
      ok: true,
      total_files: fileCount,
      total_users: userCount,
      total_searches: searchCount,
      total_unlocks: unlockCount,
      delivered_files: deliveredCount,
      searches_today: searchesToday,
      searches_week: searchesWeek,
      active_users_today: usersToday,
      chart,
      top_searches: top,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}