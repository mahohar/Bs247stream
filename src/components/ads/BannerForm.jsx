import { useState } from "react";
import { Loader2, Upload, Link2, Save, X, Code2, Image as ImageIcon } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { AD_PLACEMENTS } from "@/lib/adPlacements";
import { adCodeIssue, declaredAdSize } from "@/lib/adPresets";
import { invalidateBanners } from "@/lib/adBanners";
import BannerCodeFields from "@/components/ads/BannerCodeFields";
import { Image } from "@/components/ui/image";

const inputCls =
  "w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-primary";

export const EMPTY_BANNER = {
  name: "",
  mode: "image",
  image_url: "",
  code: "",
  preset: "custom",
  key: "",
  height: 0,
  target_url: "",
  placement: "global_bottom",
  enabled: true,
};

export default function BannerForm({ form, setForm, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const isCode = form.mode === "code";

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      setForm((f) => ({ ...f, image_url: file_url }));
    } catch (e) {
      setError("Image upload failed. Try a smaller file.");
    }
    setUploading(false);
  };

  const save = async () => {
    if (!form.name.trim()) return;
    if (isCode ? !!adCodeIssue(form.code) : !form.image_url) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        mode: form.mode || "image",
        image_url: isCode ? "" : form.image_url,
        code: isCode ? form.code : "",
        height: isCode ? declaredAdSize(form.code).height || 0 : 0,
        target_url: form.target_url,
        placement: form.placement,
        enabled: form.enabled !== false,
      };
      if (form.id) await base44.entities.AdBanner.update(form.id, payload);
      else await base44.entities.AdBanner.create(payload);
      setForm(EMPTY_BANNER);
      invalidateBanners();
      await onSaved();
    } catch (e) {
      setError("Could not save this banner. Please try again.");
    }
    setSaving(false);
  };

  const canSave =
    !!form.name.trim() && (isCode ? !adCodeIssue(form.code) : !!form.image_url);

  return (
    <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <h2 className="text-sm font-semibold">{form.id ? "Edit banner" : "New banner"}</h2>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <input
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Banner name (internal)"
          className={inputCls}
        />
        <select
          value={form.placement}
          onChange={(e) => setForm({ ...form, placement: e.target.value })}
          className={inputCls}
        >
          {AD_PLACEMENTS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setForm({ ...form, mode: "image" })}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] transition-colors ${
            !isCode ? "border-sky-500/40 bg-sky-500/10 text-sky-200" : "border-slate-700 text-slate-500"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" /> Image banner
        </button>
        <button
          onClick={() => setForm({ ...form, mode: "code" })}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] transition-colors ${
            isCode ? "border-sky-500/40 bg-sky-500/10 text-sky-200" : "border-slate-700 text-slate-500"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" /> Ad code (Adsterra)
        </button>
      </div>

      {isCode ? (
        <BannerCodeFields form={form} setForm={setForm} />
      ) : (
        <>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 px-3 py-2.5 text-xs text-slate-300 transition-colors hover:border-sky-500/60">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {form.image_url ? "Replace image" : "Upload banner image"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => upload(e.target.files?.[0])}
                disabled={uploading}
              />
            </label>
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
              <input
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="…or paste an image URL"
                className={`${inputCls} pl-9`}
              />
            </div>
          </div>

          <input
            value={form.target_url}
            onChange={(e) => setForm({ ...form, target_url: e.target.value })}
            placeholder="Target URL (where a click should go)"
            className={inputCls}
          />

          {form.image_url && (
            <Image
              src={form.image_url}
              alt="Banner preview"
              className="max-h-32 w-full rounded-lg border border-slate-800 object-cover"
            />
          )}
        </>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={save}
          disabled={saving || uploading || !canSave}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-400 disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save banner
        </button>
        <button
          onClick={() => setForm({ ...form, enabled: form.enabled === false })}
          className={`rounded-full border px-3 py-1.5 text-[11px] transition-colors ${
            form.enabled !== false
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-slate-700 text-slate-500"
          }`}
        >
          {form.enabled !== false ? "Enabled" : "Disabled"}
        </button>
        {form.id && (
          <button
            onClick={() => setForm(EMPTY_BANNER)}
            className="inline-flex items-center gap-1 text-xs text-slate-400 transition-colors hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" /> Cancel
          </button>
        )}
      </div>

      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </div>
  );
}