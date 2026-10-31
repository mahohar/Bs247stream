import { useEffect, useState } from "react";
import { Plus, Trash2, Loader2, Save, CheckCircle2, Clock, Timer } from "lucide-react";
import { base44 } from "@/api/base44Client";

const inputCls =
  "w-full bg-slate-950/60 border border-slate-800 focus:border-sky-500/60 rounded-lg px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition-colors";

function StageEditor({ title, hint, links, onLinks }) {
  const setLink = (i, key, value) => {
    const next = links.map((l, idx) => (idx === i ? { ...l, [key]: value } : l));
    onLinks(next);
  };

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
      <h3 className="font-semibold text-sm">{title}</h3>
      <p className="text-xs text-slate-500 mb-3 mt-1">{hint}</p>

      <div className="space-y-2">
        {links.map((l, i) => (
          <div key={i} className="flex flex-col sm:flex-row gap-2">
            <input
              value={l.label || ""}
              onChange={(e) => setLink(i, "label", e.target.value)}
              placeholder={`Link ${i + 1} label`}
              className={`${inputCls} sm:w-40`}
            />
            <input
              value={l.url || ""}
              onChange={(e) => setLink(i, "url", e.target.value)}
              placeholder="https://adsterra direct link"
              className={`${inputCls} flex-1`}
            />
            <button
              onClick={() => onLinks(links.filter((_, idx) => idx !== i))}
              className="self-start sm:self-auto p-2.5 rounded-lg border border-slate-800 text-slate-500 hover:text-rose-400 hover:border-rose-500/40 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={() => onLinks([...links, { label: `Sponsor link ${links.length + 1}`, url: "" }])}
        disabled={links.length >= 5}
        className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-lg px-3 py-2 hover:bg-sky-500/10 disabled:opacity-40 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Link add karo
      </button>
    </div>
  );
}

export default function AdminUnlockStages() {
  const [cfg, setCfg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    base44.entities.ShortlinkConfig
      .filter({ singleton: true }, { limit: 1 })
      .then((page) => {
        const found = (page.items || [])[0];
        setCfg(found || {
          singleton: true,
          stage1_links: [],
          stage2_links: [],
          visible_seconds: 15,
          background_seconds: 40,
          unlock_enabled: true,
        });
      })
      .catch(() => setCfg({ singleton: true, stage1_links: [], stage2_links: [], visible_seconds: 15, background_seconds: 40, unlock_enabled: true }))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    const visible = Math.max(3, Math.min(300, Number(cfg.visible_seconds) || 15));
    const background = Math.max(visible, Math.min(900, Number(cfg.background_seconds) || 40));
    const payload = {
      singleton: true,
      stage1_links: (cfg.stage1_links || []).filter((l) => l && l.url),
      stage2_links: (cfg.stage2_links || []).filter((l) => l && l.url),
      visible_seconds: visible,
      background_seconds: background,
      unlock_enabled: cfg.unlock_enabled !== false,
    };
    try {
      const rec = cfg.id
        ? await base44.entities.ShortlinkConfig.update(cfg.id, payload)
        : await base44.entities.ShortlinkConfig.create(payload);
      setCfg({ ...cfg, ...payload, id: rec.id });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {}
    setSaving(false);
  };

  if (loading || !cfg) {
    return <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-sky-400" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <h2 className="font-semibold">Unlock stages</h2>
        <p className="text-xs text-slate-500 mt-1">
          Dono stage ki Adsterra direct links. Bot file aur bot ki movie unlock — dono isi flow se jaate hain.
        </p>

        <div className="mt-4 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-400" /> User ko dikhne wala timer (sec)
            </label>
            <input
              type="number"
              min={3}
              max={300}
              value={cfg.visible_seconds}
              onChange={(e) => setCfg({ ...cfg, visible_seconds: e.target.value })}
              className={`${inputCls} sm:w-32`}
            />
            <p className="text-[11px] text-slate-600 mt-1">Screen par sirf itna hi time dikhega (default 15).</p>
          </div>
          <div>
            <label className="text-xs text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Timer className="w-3.5 h-3.5 text-sky-400" /> Background verify timer (sec)
            </label>
            <input
              type="number"
              min={3}
              max={900}
              value={cfg.background_seconds}
              onChange={(e) => setCfg({ ...cfg, background_seconds: e.target.value })}
              className={`${inputCls} sm:w-32`}
            />
            <p className="text-[11px] text-slate-600 mt-1">Server chupchap itna time verify karta hai (default 40). User ko ye nahi dikhta.</p>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={cfg.unlock_enabled !== false}
            onChange={(e) => setCfg({ ...cfg, unlock_enabled: e.target.checked })}
            className="accent-sky-500"
          />
          Two-stage unlock on rakho
        </label>
      </div>

      <StageEditor
        title="Stage 1"
        hint="Pehla page — user yahan ad kholta hai, phir timer chalta hai."
        links={cfg.stage1_links || []}
        onLinks={(links) => setCfg({ ...cfg, stage1_links: links })}
      />

      <StageEditor
        title="Stage 2"
        hint="Dusra page — yahan bhi ad + timer, uske baad file/movie unlock."
        links={cfg.stage2_links || []}
        onLinks={(links) => setCfg({ ...cfg, stage2_links: links })}
      />

      <button
        onClick={save}
        disabled={saving}
        className="inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
        {saved ? "Save ho gaya" : "Save karo"}
      </button>
    </div>
  );
}