import { useState } from "react";
import { AD_PRESETS, adCodeDetails, adCodeIssue, formatLabel, presetById, presetCode } from "@/lib/adPresets";
import AdCode from "@/components/ads/AdCode";

const INPUT = "w-full min-w-0 rounded-lg border border-input bg-background px-3 py-2.5 text-base text-foreground outline-none focus:border-primary";

export default function BannerCodeFields({ form, setForm }) {
  const [preview, setPreview] = useState(false);
  const details = adCodeDetails(form.code);
  const issue = adCodeIssue(form.code);
  const update = (field, value) => setForm((f) => {
    const current = adCodeDetails(f.code);
    const next = { ...f, [field]: value };
    next.key = field === "key" ? value : (f.key || current.key);
    next.script_url = field === "script_url" ? value : (f.script_url || current.scriptUrl);
    if (next.preset && next.preset !== "custom") next.code = presetCode(next.preset, next.key, next.script_url);
    if (!next.name && field === "preset") next.name = presetById(value)?.label || "";
    return next;
  });
  return (
    <div className="min-w-0 space-y-2.5">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <select aria-label="Ad format" value={form.preset || "custom"} onChange={(e) => update("preset", e.target.value)} className={INPUT}>
          <option value="custom">Original provider code (recommended)</option>
          {AD_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <input aria-label="Ad unit key" value={form.key || details.key} onChange={(e) => update("key", e.target.value)} disabled={!presetById(form.preset)} placeholder="Ad unit key from provider" className={`${INPUT} disabled:opacity-50`} />
      </div>
      {presetById(form.preset) && <input aria-label="Provider script URL" value={form.script_url || details.scriptUrl} onChange={(e) => update("script_url", e.target.value)} placeholder="Paste the exact HTTPS script URL from your ad code" className={INPUT} />}
      <textarea aria-label="Complete advertisement code" value={form.code || ""} onChange={(e) => setForm({ ...form, code: e.target.value, preset: "custom", key: "", script_url: "" })} placeholder="Paste the complete original banner or native code from your provider" rows={6} className={`${INPUT} font-mono`} />
      <p className="text-xs text-muted-foreground">Detected: {formatLabel(form.code)}. Fixed banners keep their proportions; native ads use their content height.</p>
      {issue && <p role="status" className="text-xs text-destructive">{issue}</p>}
      <button type="button" disabled={!!issue} onClick={() => setPreview(!preview)} className="rounded-lg border border-border px-3 py-2 text-xs text-primary disabled:opacity-40">{preview ? "Close preview" : "Preview ad"}</button>
      {preview && !issue && <div className="rounded-lg border border-border bg-background p-2"><AdCode key={form.code} code={form.code} diagnostics /></div>}
      <p className="text-xs text-muted-foreground">Use the script URL assigned to this ad unit, not a guessed host. A preview can count as a view at the ad network.</p>
    </div>
  );
}