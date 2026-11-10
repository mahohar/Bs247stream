import { useEffect, useState } from "react";
import { Gift, Loader2, Save, CheckCircle2, Users, Ticket, Download } from "lucide-react";
import { base44 } from "@/api/base44Client";

const inputCls =
  "w-full bg-slate-950/60 border border-slate-800 focus:border-sky-500/60 rounded-lg px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition-colors";

export default function AdminReferrals() {
  const [cfg, setCfg] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    base44.entities.ShortlinkConfig
      .filter({ singleton: true }, { limit: 1 })
      .then((page) => {
        const found = (page.items || [])[0];
        setCfg(found || { singleton: true, referral_enabled: true, referral_rewards: 1 });
      })
      .catch(() => setCfg({ singleton: true, referral_enabled: true, referral_rewards: 1 }))
      .finally(() => setLoading(false));

    base44.entities.ReferralProfile
      .list({ sort: "-completed", limit: 20 })
      .then((page) => setProfiles(page.items || []))
      .catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    const appUrl = String(cfg.android_app_url || "").trim();
    const payload = {
      referral_enabled: cfg.referral_enabled !== false,
      referral_rewards: Math.max(1, Math.min(20, Number(cfg.referral_rewards) || 1)),
      android_app_url: /^https?:\/\//i.test(appUrl) ? appUrl : "",
    };
    try {
      if (cfg.id) {
        await base44.entities.ShortlinkConfig.update(cfg.id, payload);
        setCfg({ ...cfg, ...payload });
      } else {
        const rec = await base44.entities.ShortlinkConfig.create({ singleton: true, ...payload });
        setCfg({ ...cfg, ...payload, id: rec.id });
      }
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
        <div className="flex items-center gap-2">
          <Gift className="w-4 h-4 text-sky-400" />
          <h2 className="font-semibold">Referral rewards</h2>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Referrer ko reward sirf tab milta hai jab uska referred user apna pehla unlock complete kare.
          Reward = free unlock credits, jisse woh sponsor stages skip kar sakta hai.
        </p>

        <div className="mt-4 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Ticket className="w-3.5 h-3.5 text-sky-400" /> Free unlocks per referral
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={cfg.referral_rewards ?? 1}
              onChange={(e) => setCfg({ ...cfg, referral_rewards: e.target.value })}
              className={`${inputCls} sm:w-32`}
            />
            <p className="text-[11px] text-slate-600 mt-1">Default 1. Max 20.</p>
          </div>
          <div>
            <label className="text-xs text-slate-400 flex items-center gap-1.5 mb-1.5">
              <Download className="w-3.5 h-3.5 text-sky-400" /> Android app download link
            </label>
            <input
              type="url"
              value={cfg.android_app_url || ""}
              onChange={(e) => setCfg({ ...cfg, android_app_url: e.target.value })}
              placeholder="https://play.google.com/store/apps/details?id=..."
              className={inputCls}
            />
            <p className="text-[11px] text-slate-600 mt-1">
              Khali chhodo to dashboard par download button nahi dikhega.
            </p>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={cfg.referral_enabled !== false}
            onChange={(e) => setCfg({ ...cfg, referral_enabled: e.target.checked })}
            className="accent-sky-500"
          />
          Referral program on rakho
        </label>

        <button
          onClick={save}
          disabled={saving}
          className="mt-4 inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white text-sm font-semibold rounded-xl px-5 py-2.5 transition-colors"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
          {saved ? "Save ho gaya" : "Save karo"}
        </button>
      </div>

      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-sky-400" />
          <h2 className="font-semibold">Top referrers</h2>
        </div>
        {profiles.length === 0 ? (
          <p className="text-xs text-slate-500 mt-2">Abhi koi referral nahi hua.</p>
        ) : (
          <div className="mt-3 divide-y divide-slate-800">
            {profiles.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-200 font-mono">{p.code}</p>
                  <p className="text-[11px] text-slate-500">
                    Invited {p.invited || 0} · Completed {p.completed || 0}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-emerald-300">
                  {p.balance || 0} credit{(p.balance || 0) === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}