import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    let body = {};
    try { body = await req.json(); } catch (e) {}
    const days = Math.min(90, Math.max(1, Number(body.days) || 7));

    const Ent = base44.asServiceRole.entities;
    const fromIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const weekIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const staleIso = new Date(Date.now() - 15 * 60 * 1000).toISOString();

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const todayIso = startOfDay.toISOString();

    const [
      fileCount, userCount, searchCount, unlockCount, deliveredCount,
      rangeSearches, deliveryFailed, rangePage, searchesToday, searchesWeek, usersToday,
      deleteQueue, deleteFailed, deleteDone, bannedUsers,
    ] = await Promise.all([
      Ent.FileIndex.count({}),
      Ent.BotUser.count({}),
      Ent.SearchStat.count({}),
      Ent.UnlockRequest.count({ unlocked: true }),
      Ent.UnlockRequest.count({ delivered: true }),
      Ent.SearchStat.count({ created_date: { $gte: fromIso } }),
      Ent.UnlockRequest.count({ unlocked: true, delivered: false, created_date: { $lt: staleIso } }),
      Ent.SearchStat.filter({ created_date: { $gte: fromIso } }, { sort: '-created_date', limit: 500 }),
      Ent.SearchStat.count({ created_date: { $gte: todayIso } }),
      Ent.SearchStat.count({ created_date: { $gte: weekIso } }),
      Ent.BotUser.count({ last_seen: { $gte: todayIso } }),
      Ent.PendingDelete.count({ done: false }),
      Ent.PendingDelete.count({ status: 'failed' }),
      Ent.PendingDelete.count({ status: 'deleted' }),
      Ent.BotUser.count({ banned: true }),
    ]);

    const items = rangePage.items || [];
    const byDay = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      byDay[d.toISOString().slice(0, 10)] = 0;
    }

    const byQuery = {};
    const byMiss = {};
    let noResult = 0;
    let resultSum = 0;
    let resultRecords = 0;
    let slowest = 0;

    for (const s of items) {
      const day = String(s.created_date || "").slice(0, 10);
      if (day in byDay) byDay[day] += 1;
      const q = String(s.query || "").toLowerCase().trim().slice(0, 40);
      if (s.found) {
        if (q) byQuery[q] = (byQuery[q] || 0) + 1;
      } else {
        noResult++;
        if (q) byMiss[q] = (byMiss[q] || 0) + 1;
      }
      if (typeof s.result_count === 'number') {
        resultSum += s.result_count;
        resultRecords++;
      }
      if (typeof s.duration_ms === 'number' && s.duration_ms > slowest) slowest = s.duration_ms;
    }

    const chart = Object.entries(byDay).map(([day, count]) => ({ day: day.slice(5), searches: count }));
    const top = Object.entries(byQuery).sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([query, count]) => ({ query, count }));
    const misses = Object.entries(byMiss).sort((a, b) => b[1] - a[1]).slice(0, 10)
      .map(([query, count]) => ({ query, count }));

    return Response.json({
      ok: true,
      days,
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
      searches_range: rangeSearches,
      no_result_searches: noResult,
      no_result_percent: rangeSearches ? Math.round((noResult / rangeSearches) * 100) : 0,
      avg_results: resultRecords ? Math.round((resultSum / resultRecords) * 10) / 10 : null,
      slowest_search_ms: slowest || null,
      delivery_failed: deliveryFailed,
      top_misses: misses,
      delete_queue: deleteQueue,
      delete_failed: deleteFailed,
      delete_done: deleteDone,
      banned_users: bannedUsers,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}