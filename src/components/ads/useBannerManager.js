import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { invalidateBanners } from "@/lib/adBanners";

export default function useBannerManager() {
  const [banners, setBanners] = useState([]);
  const [totals, setTotals] = useState({});
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true);
    try {
      const [page, result] = await Promise.all([
        base44.entities.AdBanner.list({ sort: "-created_date", limit: 50 }),
        base44.entities.AdBanner.aggregate({ groupBy: "enabled", sum: ["impressions", "clicks"] }),
      ]);
      setBanners(page.items || []);
      setCursor(page.next_cursor);
      setHasMore(!!page.has_more);
      const rows = result.rows || [];
      setTotals({
        count: rows.reduce((sum, row) => sum + row.count, 0),
        active: rows.filter((row) => row.enabled !== false).reduce((sum, row) => sum + row.count, 0),
        impressions: rows.reduce((sum, row) => sum + (Number(row.sum_impressions) || 0), 0),
        clicks: rows.reduce((sum, row) => sum + (Number(row.sum_clicks) || 0), 0),
      });
      setError("");
    } catch (e) { setError("Could not load banners. Please try again."); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const page = await base44.entities.AdBanner.list({ sort: "-created_date", limit: 50, cursor });
      setBanners((list) => [...list, ...(page.items || [])]);
      setCursor(page.next_cursor); setHasMore(!!page.has_more); setError("");
    } catch (e) { setError("Could not load more banners."); }
    setLoadingMore(false);
  };
  const change = async (operation) => {
    try { await operation(); invalidateBanners(); await load(); return true; }
    catch (e) { setError("Could not update this banner. Please try again."); return false; }
  };
  return { banners, totals, loading, loadingMore, error, hasMore, load, loadMore,
    toggle: (b) => change(() => base44.entities.AdBanner.update(b.id, { enabled: b.enabled === false })),
    remove: (id) => change(() => base44.entities.AdBanner.delete(id)),
  };
}