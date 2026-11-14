import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Megaphone, ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AdminGate from "@/components/AdminGate";
import BannerForm, { EMPTY_BANNER } from "@/components/ads/BannerForm";
import BannerList from "@/components/ads/BannerList";
import AdTotals from "@/components/ads/AdTotals";
import AdGuide from "@/components/ads/AdGuide";

export default function AdSettings() {
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(EMPTY_BANNER);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const page = await base44.entities.AdBanner.filter({}, { sort: "-created_date", limit: 50 });
      setBanners(page.items || []);
      setError("");
    } catch (e) {
      setError("Could not load your banners. Please refresh.");
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (banner) => {
    const enabled = banner.enabled === false;
    try {
      await base44.entities.AdBanner.update(banner.id, { enabled });
      setBanners((list) => list.map((b) => (b.id === banner.id ? { ...b, enabled } : b)));
      setError("");
    } catch (e) {
      setError("Could not update that banner. Please try again.");
    }
  };

  const remove = async (id) => {
    try {
      await base44.entities.AdBanner.delete(id);
      setBanners((list) => list.filter((b) => b.id !== id));
      if (form.id === id) setForm(EMPTY_BANNER);
      setError("");
    } catch (e) {
      setError("Could not delete that banner. Please try again.");
    }
  };

  return (
    <AdminGate>
      <div className="min-h-screen bg-background text-foreground">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-sky-500/10 blur-[120px]" />
          <div className="absolute top-1/2 -right-40 h-[26rem] w-[26rem] rounded-full bg-indigo-600/10 blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition-colors hover:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Admin panel
          </Link>
          <h1 className="mt-2 inline-flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <Megaphone className="h-5 w-5 text-sky-400" /> Ad management
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Paste Adsterra ad codes or upload banners, then switch each placement on or off. Uploaded images are
            stored publicly — anyone with the link can open them.
          </p>

          {error && (
            <p className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </p>
          )}

          <div className="mt-6 space-y-4">
            <BannerForm form={form} setForm={setForm} onSaved={load} />
            <AdTotals banners={banners} loading={loading} />
            <BannerList
              banners={banners}
              loading={loading}
              onToggle={toggle}
              onEdit={(b) => setForm({ ...EMPTY_BANNER, ...b })}
              onDelete={remove}
            />
            <AdGuide />
          </div>
        </div>
      </div>
    </AdminGate>
  );
}