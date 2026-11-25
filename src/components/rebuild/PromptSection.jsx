import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function PromptSection({ index, title, body, onCopy, copied }) {
  const [open, setOpen] = useState(index < 2);
  const isCopied = copied === index;

  return (
    <section
      id={`section-${index}`}
      className="neon-panel overflow-hidden scroll-mt-24"
    >
      <div className="flex items-center gap-2 px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="min-w-0 flex-1 text-left"
        >
          <h2 className="truncate font-heading text-[13px] font-semibold tracking-tight sm:text-sm">
            {title}
          </h2>
        </button>
        <button
          type="button"
          onClick={() => onCopy(body, index)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-foreground/75 transition-colors hover:text-primary"
        >
          {isCopied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
          {isCopied ? "Copied" : "Copy"}
        </button>
      </div>

      {open && (
        <pre className="max-h-[70vh] overflow-auto border-t border-white/[0.06] bg-black/20 px-4 py-3.5 font-mono text-[11.5px] leading-relaxed text-foreground/80 whitespace-pre-wrap break-words sm:px-5 sm:text-xs">
          {body}
        </pre>
      )}
    </section>
  );
}