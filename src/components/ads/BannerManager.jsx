import { useState } from "react";
import { Loader2 } from "lucide-react";
import BannerForm, { EMPTY_BANNER } from "@/components/ads/BannerForm";
import BannerList from "@/components/ads/BannerList";
import AdTotals from "@/components/ads/AdTotals";
import AdGuide from "@/components/ads/AdGuide";
import useBannerManager from "@/components/ads/useBannerManager";

export default function BannerManager() {
  const [form, setForm] = useState(EMPTY_BANNER);
  const manager = useBannerManager();
  const remove = async (id) => {
    if (!window.confirm("Delete this advertisement?")) return;
    const removed = await manager.remove(id);
    if (removed && form.id === id) setForm(EMPTY_BANNER);
  };
  return (
    <div className="min-w-0 space-y-4">
      {manager.error && <div role="alert" className="rounded-xl border border-destructive/30 p-3 text-xs text-destructive">{manager.error}<button type="button" onClick={manager.load} className="ml-3 underline">Retry</button></div>}
      <BannerForm form={form} setForm={setForm} onSaved={manager.load} />
      <AdTotals totals={manager.totals} loading={manager.loading} />
      <BannerList banners={manager.banners} loading={manager.loading} onToggle={manager.toggle} onEdit={(b) => setForm({ ...EMPTY_BANNER, ...b })} onDelete={remove} />
      {manager.hasMore && <button type="button" disabled={manager.loadingMore} onClick={manager.loadMore} className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm text-primary disabled:opacity-40">{manager.loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}Load more ads</button>}
      <AdGuide />
    </div>
  );
}