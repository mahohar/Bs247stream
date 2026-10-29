import { useEffect, useState } from "react";
import { Plus, Trash2, Loader2, Save, Image as ImageIcon } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";

const inputCls =
  "w-full bg-slate-950/60 border border-slate-800 focus:border-sky-500/60 rounded-lg px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition-colors";

const PLACEMENTS = [
  { value: "home_top", label: "Home — top" },
  { value: "home_inline", label: "Home — blog ke niche" },
  { value: "post_top", label: "Blog post — upar" },
  { value: "post_bottom", label: "Blog post — niche" },
  { value: "unlock_stage1", label: "Unlock stage 1" },
  { value: "unlock_stage2", label: "Unlock stage 2" },
];

const EMPTY = { name: "", image_url: "", target_url: "", placement: "home_top", enabled: true };

export default function AdminBanners() {
  const [banners, setBanners] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const page = await base44.entities.AdBanner.filter({}, { sort: "-created_date", limit: 50 });
      setBanners(page.items || []);
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name || !form.image_url) return;
    setSaving(true);
    try {
      if (form.id) await base44.entities.AdBanner.update(form.id, form);
      else await base44.entities.AdBanner.create(form);
      setForm(EMPTY);
      await load();
    } catch (e) {}
    setSaving(false);
  };

  const remove = async (id) => {
    try {
      await base44.entities.AdBanner.delete(id);
      setBanners((b) => b.filter((x) => x.id !== id));
      if (form.id === id) setForm(EMPTY);
    } catch (e) {}
  };

  const toggle = async (banner) => {
    try {
      await base44.entities.AdBanner.update(banner.id, { enabled: banner.enabled === false });
      setBanners((list) => list.map((b) => (b.id === banner.id ? { ...b, enabled: b.enabled === false } : b)));
    } catch (e) {}
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-sky-400" />
          <h2 className="font-semibold">{form.id ? "Banner edit karo" : "Naya banner"}</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Banner name (internal)" className={inputCls} />
          <select value={form.placement} onChange={(e) => setForm({ ...form, placement: e.target.value })} className={inputCls}>
            {PLACEMENTS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </div>
        <input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="Banner image URL (Adsterra banner ya apni image)" className={inputCls} />
        <input value={form.target_url} onChange={(e) => setForm({ ...form, target_url: e.target.value })} placeholder="Click par kahan jaaye (direct link)" className={inputCls} />

        <div className="flex items-center gap-2">
          <button
            onClick={save}
            disabled={saving || !form.name || !form.image_url}
            className="inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white text-sm font-semibold rounded-xl px-4 py-2.5 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
          </button>
          {form.id && (
            <button onClick={() => setForm(EMPTY)} className="text-xs text-slate-400 hover:text-slate-200">Cancel</button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-sky-400" /></div>
      ) : banners.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-800 rounded-2xl">
          Abhi koi banner nahi — upar se add karo.
        </p>
      ) : (
        <div className="space-y-2">
          {banners.map((b) => (
            <div key={b.id} className="flex items-center gap-3 bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
              <div className="w-24 h-14 shrink-0 rounded-lg overflow-hidden bg-slate-950 border border-slate-800">
                {b.image_url ? <Image src={b.image_url} alt={b.name} className="w-full h-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{b.name}</div>
                <div className="text-[11px] text-slate-500 truncate">
                  {PLACEMENTS.find((p) => p.value === b.placement)?.label || b.placement}
                  {b.target_url ? " · link set" : ""}
                </div>
              </div>
              <button
                onClick={() => toggle(b)}
                className={`shrink-0 text-[11px] rounded-full px-2.5 py-1 border transition-colors ${
                  b.enabled !== false
                    ? "border-emerald-500/40 text-emerald-300 bg-emerald-500/10"
                    : "border-slate-700 text-slate-500"
                }`}
              >
                {b.enabled !== false ? "On" : "Off"}
              </button>
              <button onClick={() => setForm({ ...EMPTY, ...b })} className="shrink-0 text-xs text-slate-400 hover:text-slate-200 px-1">Edit</button>
              <button onClick={() => remove(b.id)} className="shrink-0 p-2 text-slate-500 hover:text-rose-400 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => setForm(EMPTY)}
        className="inline-flex items-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-lg px-3 py-2 hover:bg-sky-500/10 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Blank form
      </button>
    </div>
  );
}