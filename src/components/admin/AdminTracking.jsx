import { useEffect, useState } from "react";
import { Activity, Check, Loader2, Save, ShieldCheck } from "lucide-react";
import { base44 } from "@/api/base44Client";
import LiveNowCard from "@/components/analytics/LiveNowCard";

const GTM_RE = /GTM-[A-Z0-9]{4,12}/i;
const INPUT =
  "w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-3 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-500/60 focus:outline-none";

// Admin-only: Google Tag Manager code yahan se manage hota hai.
// Site par script siteInfo function ke through load hoti hai — koi code change nahi chahiye.
export default function AdminTracking() {
  const [record, setRecord] = useState(null);
  const [code, setCode] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [liveBadge, setLiveBadge] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    base44.entities.SiteConfig.filter({ singleton: true }, { limit: 1 })
      .then((page) => {
        const rec = page.items?.[0] || null;
        setRecord(rec);
        setCode(rec?.gtm_id || "");
        setEnabled(rec ? rec.tracking_enabled !== false : true);
        setLiveBadge(rec ? rec.live_badge_enabled !== false : true);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const extractId = (value) => {
    const match = String(value || "").match(GTM_RE);
    return match ? match[0].toUpperCase() : "";
  };

  const save = async () => {
    setMessage(null);
    const id = extractId(code);
    if (code.trim() && !id) {
      setMessage({ ok: false, text: "That does not look like a GTM container. Paste the full snippet or an ID like GTM-ABC1234." });
      return;
    }
    setSaving(true);
    try {
      const data = { tracking_enabled: Boolean(id) && enabled, gtm_id: id, live_badge_enabled: liveBadge, singleton: true };
      const saved = record ? await base44.entities.SiteConfig.update(record.id, data) : await base44.entities.SiteConfig.create(data);
      setRecord(saved);
      setCode(id);
      setMessage({
        ok: true,
        text: data.tracking_enabled ? `Saved — ${id} loads on the site from now on.` : "Saved — tracking is off.",
      });
    } catch (e) {
      setMessage({ ok: false, text: "Could not save. Please try again." });
    }
    setSaving(false);
  };

  const activeId = extractId(code);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
          <Activity className="h-4 w-4 shrink-0 text-sky-400" /> Google Tag Manager / Analytics
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Paste your Google Tag Manager container snippet (or just the ID). It is loaded on the site automatically —
          no code change, no publish needed. With GTM you can add Google Analytics, Ads, Meta Pixel and any other tag
          from the Google Tag Manager dashboard itself.
        </p>

        {loading ? (
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading current settings…
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                Container snippet or ID
              </label>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={4}
                placeholder={'<script>...</script>  ya phir sada  GTM-MBJNMF7S'}
                className={`${INPUT} font-mono text-[12px] leading-relaxed`}
              />
              <p className="mt-1.5 text-[11px] text-slate-500">
                {activeId ? (
                  <span className="text-emerald-400">Container detected: {activeId}</span>
                ) : (
                  "No valid container ID found yet."
                )}
              </p>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-3">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-500"
              />
              <span className="text-xs leading-relaxed text-slate-300">
                Load this container on the site
                <span className="block text-[11px] text-slate-500">Turn off to stop all tags without deleting the ID.</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/50 px-3.5 py-3">
              <input
                type="checkbox"
                checked={liveBadge}
                onChange={(e) => setLiveBadge(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-sky-500"
              />
              <span className="text-xs leading-relaxed text-slate-300">
                Show the live visitor count on the site
                <span className="block text-[11px] text-slate-500">A small “N visitors live” pill on the home page.</span>
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={save}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-5 py-3 text-sm font-medium text-white transition-all hover:from-sky-400 hover:to-indigo-400 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
              </button>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5" /> Admin only
              </span>
            </div>

            {message && (
              <p className={`flex items-center gap-1.5 text-xs ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>
                {message.ok && <Check className="h-3.5 w-3.5" />} {message.text}
              </p>
            )}
          </div>
        )}
      </div>

      <LiveNowCard />

      <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-5">
        <p className="text-xs font-semibold text-sky-200">What you can add from this tracking code</p>
        <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-sky-200/80">
          <li>· Google Analytics 4 traffic, realtime users, sources, countries and devices.</li>
          <li>· Conversion events: unlock clicks, earn-offer completions, referral signups.</li>
          <li>· Google Ads and Meta Pixel remarketing for people who searched a file or registered.</li>
          <li>· Custom events from this app are pushed as page views on every route change.</li>
        </ul>
      </div>
    </div>
  );
}