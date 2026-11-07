import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Megaphone, ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AdminGate from "@/components/AdminGate";
import BannerForm, { EMPTY_BANNER } from "@/components/ads/BannerForm";
import BannerList from "@/components/ads/BannerList";

export default function AdSettings() {
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(EMPTY_BANNER);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const page = await base44.entities.AdBanner.filter({}, { sort: "-created_date", limit: 50 });
      setBanners(page.items || []);
    } catch (e) {
      setBanners([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const toggle = async (banner) => {
    const enabled = banner.enabled === false;
    await base44.entities.AdBanner.update(banner.id, { enabled });
    setBanners((list) => list.map((b) => (b.id === banner.id ? { ...b, enabled } : b)));
  };

  const remove = async (id) => {
    await base44.entities.AdBanner.delete(id);
    setBanners((list) => list.filter((b) => b.id !== id));
    if (form.id === id) setForm(EMPTY_BANNER);
  };

  return (
    <AdminGate>
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <div className="fixed inset-0 pointer-events-none">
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
            Upload banners, set target links and switch each placement on or off. Images are stored publicly
            — anyone with the link can open them.
          </p>

          <div className="mt-6 space-y-4">
            <BannerForm form={form} setForm={setForm} onSaved={load} />
            <BannerList
              banners={banners}
              loading={loading}
              onToggle={toggle}
              onEdit={(b) => setForm({ ...EMPTY_BANNER, ...b })}
              onDelete={remove}
            />
          </div>
        </div>
      </div>
    </AdminGate>
  );
}