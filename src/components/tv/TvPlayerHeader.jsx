import { useState } from "react";
import { X, Copy, Check, ExternalLink, Radio } from "lucide-react";

export default function TvPlayerHeader({ channel, label, onClose }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(channel.url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { setCopied(false); }
  };
  const control = "grid h-8 w-8 place-items-center rounded-full bg-secondary text-foreground/70 transition-colors hover:text-primary";
  return (
    <div className="flex items-center gap-3 border-b border-border px-3 py-2.5 sm:px-4">
      <Radio className="h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{channel.name}</p>
        <p className="truncate text-[11px] text-muted-foreground">{channel.group || "Live TV"} · {label}</p>
      </div>
      <button type="button" onClick={copy} className={control} aria-label="Copy stream link">
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
      </button>
      <a href={channel.url} target="_blank" rel="noreferrer" className={control} aria-label="Open stream in a new tab">
        <ExternalLink className="h-4 w-4" />
      </a>
      <button type="button" onClick={onClose} className={control} aria-label="Close player"><X className="h-4 w-4" /></button>
    </div>
  );
}