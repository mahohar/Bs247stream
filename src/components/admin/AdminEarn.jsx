import { useEffect, useState } from "react";
import { Coins, Plus, Trash2, Save, Loader2, Copy, Check, RefreshCw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import EarnTemplates from "@/components/admin/EarnTemplates";
import { DEFAULT_TEMPLATE_ID, EARN_TEMPLATES } from "@/lib/earnTemplates";

const POSTBACK_BASE = "https://telefilter.base44.app/functions/earnPostback";

const inputCls =
  "w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-primary/60";

const EMPTY = {
  title: "",
  note: "",
  url: "",
  credits: 1,
  seconds: 30,
  cooldown_minutes: 60,
  postback_key: "",
  order: 0,
  enabled: true,
};

const newKey = () => (crypto.randomUUID?.() || String(Date.now())).replace(/-/g, "").slice(0, 24);

const STATUS_TONE = {
  earned: "text-emerald-300",
  pending: "text-amber-300",
  rejected: "text-rose-300",
};

export default function AdminEarn() {
  const [offers, setOffers] = useState([]);
  const [conversions, setConversions] = useState([]);
  const [form, setForm] = useState({ ...EMPTY, postback_key: newKey() });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  const [bulk, setBulk] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);
  const [templateId, setTemplateId] = useState(DEFAULT_TEMPLATE_ID);

  const activeTemplate = EARN_TEMPLATES.find((t) => t.id === templateId) || EARN_TEMPLATES[0];

  const applyTemplate = (template) => {
    setTemplateId(template.id);
    setForm((f) => ({
      ...EMPTY,
      ...template.values,
      id: f.id,
      url: f.url || "",
      postback_key: f.postback_key || newKey(),
    }));
  };

  const load = async () => {
    try {
      const [offerPage, convPage] = await Promise.all([
        base44.entities.EarnOffer.filter({}, { sort: "order", limit: 50 }),
        base44.entities.EarnConversion.filter({}, { sort: "-created_date", limit: 15 }),
      ]);
      setOffers(offerPage.items || []);
      setConversions(convPage.items || []);
    } catch (e) {
      setError("Could not load earn offers.");
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    if (!form.title || !/^https?:\/\//i.test(form.url || "")) return;
    setSaving(true);
    setError("");
    const payload = {
      title: form.title,
      note: form.note || "",
      url: form.url,
      credits: Math.max(1, Math.min(50, Number(form.credits) || 1)),
      seconds: Math.max(5, Number(form.seconds) || 30),
      cooldown_minutes: Math.max(1, Math.min(1440, Number(form.cooldown_minutes) || 60)),
      postback_key: form.postback_key || newKey(),
      order: Number(form.order) || 0,
      enabled: form.enabled !== false,
    };
    try {
      if (form.id) await base44.entities.EarnOffer.update(form.id, payload);
      else await base44.entities.EarnOffer.create(payload);
      setForm({ ...EMPTY, postback_key: newKey() });
      await load();
    } catch (e) {
      setError("Could not save this offer.");
    }
    setSaving(false);
  };

  const toggle = async (offer) => {
    const enabled = offer.enabled === false;
    try {
      await base44.entities.EarnOffer.update(offer.id, { enabled });
      setOffers((list) => list.map((o) => (o.id === offer.id ? { ...o, enabled } : o)));
    } catch (e) {
      setError("Could not update that offer.");
    }
  };

  const remove = async (id) => {
    try {
      await base44.entities.EarnOffer.delete(id);
      setOffers((list) => list.filter((o) => o.id !== id));
      if (form.id === id) setForm({ ...EMPTY, postback_key: newKey() });
    } catch (e) {
      setError("Could not delete that offer.");
    }
  };

  const addBulk = async () => {
    const urls = bulk
      .split(/[\s,]+/)
      .map((u) => u.trim())
      .filter((u) => /^https?:\/\//i.test(u));
    if (!urls.length) {
      setError("Paste at least one Adsterra link (one per line).");
      return;
    }
    setBulkSaving(true);
    setError("");
    const base = offers.length;
    const tpl = activeTemplate.values;
    const payloads = urls.slice(0, 20).map((url, i) => ({
      title: `${tpl.title} ${base + i + 1}`,
      note: tpl.note || "",
      url,
      credits: Number(tpl.credits) || 1,
      seconds: Number(tpl.seconds) || 30,
      cooldown_minutes: Number(tpl.cooldown_minutes) || 60,
      postback_key: newKey(),
      order: base + i,
      enabled: true,
    }));
    try {
      await base44.entities.EarnOffer.bulkCreate(payloads);
      setBulk("");
      await load();
    } catch (e) {
      setError("Could not add those links.");
    }
    setBulkSaving(false);
  };

  const copy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(""), 1600);
    } catch (e) {}
  };

  const postbackUrl = (offer) =>
    `${POSTBACK_BASE}?offer=${offer.id}&user={user_id}&key=${offer.postback_key || ""}&event={event_id}`;

  return (
    <div className="space-y-4">
      <EarnTemplates activeId={templateId} onPick={applyTemplate} />

      <div className="rounded-2xl border border-white/10 bg-card/60 p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Coins className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold">{form.id ? "Edit earn offer" : "New earn offer"}</h2>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          Users open the link, stay on it for the visit seconds, then claim — the server checks the visit time.
          Every offer is locked for the cooldown minutes after a claim, so nobody can farm it. Network postbacks
          (with the key below) also add credits.
        </p>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Offer title (e.g. Install & open the app)"
            className={inputCls}
          />
          <input
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="Short description for users"
            className={inputCls}
          />
        </div>

        <input
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          placeholder="Offer link (Adsterra direct link)"
          className={`${inputCls} mt-2.5`}
        />

        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-4">
          <label className="text-[11px] text-muted-foreground">
            Credits
            <input
              type="number"
              min={1}
              max={50}
              value={form.credits}
              onChange={(e) => setForm({ ...form, credits: e.target.value })}
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className="text-[11px] text-muted-foreground">
            Visit seconds
            <input
              type="number"
              min={5}
              max={600}
              value={form.seconds}
              onChange={(e) => setForm({ ...form, seconds: e.target.value })}
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className="text-[11px] text-muted-foreground">
            Same offer after (min)
            <input
              type="number"
              min={1}
              max={1440}
              value={form.cooldown_minutes}
              onChange={(e) => setForm({ ...form, cooldown_minutes: e.target.value })}
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className="text-[11px] text-muted-foreground">
            Order
            <input
              type="number"
              value={form.order}
              onChange={(e) => setForm({ ...form, order: e.target.value })}
              className={`${inputCls} mt-1`}
            />
          </label>
        </div>

        <div className="mt-2.5 flex items-center gap-2">
          <input
            value={form.postback_key}
            onChange={(e) => setForm({ ...form, postback_key: e.target.value })}
            placeholder="Postback secret key"
            className={`${inputCls} font-mono text-[11px]`}
          />
          <button
            type="button"
            onClick={() => setForm({ ...form, postback_key: newKey() })}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2.5 text-[11px] text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Key
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            onClick={save}
            disabled={saving || !form.title || !/^https?:\/\//i.test(form.url || "")}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save offer
          </button>
          <button
            onClick={() => setForm({ ...form, enabled: form.enabled === false })}
            className={`rounded-full border px-3 py-1.5 text-[11px] ${
              form.enabled !== false
                ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                : "border-white/10 text-muted-foreground"
            }`}
          >
            {form.enabled !== false ? "Enabled" : "Disabled"}
          </button>
          {form.id && (
            <button
              onClick={() => setForm({ ...EMPTY, postback_key: newKey() })}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Cancel
            </button>
          )}
          <button
            onClick={() => setForm({ ...EMPTY, postback_key: newKey() })}
            className="inline-flex items-center gap-1 text-xs text-primary/80 hover:text-primary"
          >
            <Plus className="h-3.5 w-3.5" /> Blank form
          </button>
        </div>

        {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
      </div>

      <div className="rounded-2xl border border-white/10 bg-card/60 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Quick add — paste Adsterra links</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          One link per line. Each link becomes a ready offer from the selected template (
          {activeTemplate.label}: {activeTemplate.values.credits} credit
          {Number(activeTemplate.values.credits) > 1 ? "s" : ""}, {activeTemplate.values.seconds}s visit,{" "}
          {activeTemplate.values.cooldown_minutes}m lock). Edit the title later if you want.
        </p>
        <textarea
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          rows={4}
          placeholder={"https://...adsterra-link-1\nhttps://...adsterra-link-2"}
          className={`${inputCls} mt-2.5 font-mono text-[11px]`}
        />
        <button
          onClick={addBulk}
          disabled={bulkSaving || !bulk.trim()}
          className="mt-2.5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          {bulkSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add offers
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : offers.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 py-8 text-center text-xs text-muted-foreground">
          No earn offers yet — add one above.
        </p>
      ) : (
        <div className="space-y-2">
          {offers.map((offer) => (
            <div key={offer.id} className="rounded-xl border border-white/10 bg-card/60 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{offer.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {offer.credits || 1} credit{(offer.credits || 1) > 1 ? "s" : ""} · {offer.seconds || 30}s ·{" "}
                    {offer.cooldown_minutes || 60}m lock · {offer.opens || 0} opens · {offer.claimed || 0} claimed
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">{offer.url}
                  </p>
                </div>
                <button
                  onClick={() => toggle(offer)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${
                    offer.enabled !== false
                      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                      : "border-white/10 text-muted-foreground"
                  }`}
                >
                  {offer.enabled !== false ? "On" : "Off"}
                </button>
                <button onClick={() => setForm({ ...EMPTY, ...offer })} className="shrink-0 px-1 text-xs text-muted-foreground hover:text-foreground">
                  Edit
                </button>
                <button onClick={() => remove(offer.id)} className="shrink-0 p-1.5 text-muted-foreground hover:text-rose-400">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2 flex items-start gap-2 rounded-lg bg-white/[0.03] p-2">
                <code className="min-w-0 flex-1 break-all text-[10px] leading-relaxed text-muted-foreground">
                  {postbackUrl(offer)}
                </code>
                <button
                  onClick={() => copy(postbackUrl(offer), offer.id)}
                  className="shrink-0 rounded-md border border-white/10 p-1.5 text-muted-foreground hover:text-primary"
                  aria-label="Copy postback URL"
                >
                  {copied === offer.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-card/60 p-4">
        <h2 className="text-sm font-semibold">Recent completions</h2>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Replace <code>{`{user_id}`}</code> and <code>{`{event_id}`}</code> with your network's macros. The response is plain
          “OK”, so most networks accept it straight away.
        </p>
        {conversions.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">No completions yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {conversions.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs text-foreground/90">{c.offer_title || "Offer"}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{c.user_email || c.user_id}</p>
                </div>
                <span className={`shrink-0 text-[11px] font-semibold ${STATUS_TONE[c.status] || "text-muted-foreground"}`}>
                  {c.status} · {c.credits || 0}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}