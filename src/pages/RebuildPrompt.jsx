import { useState } from "react";
import { Check, Copy, Download, FileText } from "lucide-react";
import { PROMPT_SECTIONS, FULL_PROMPT } from "@/lib/rebuildPrompt";
import PromptSection from "@/components/rebuild/PromptSection";
import Seo from "@/components/Seo";

const WORDS = FULL_PROMPT.trim().split(/\s+/).length;

export default function RebuildPrompt() {
  const [copied, setCopied] = useState(-1);

  const copy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(-1), 1600);
    } catch (e) {
      setCopied(-1);
    }
  };

  const download = () => {
    const blob = new Blob([FULL_PROMPT], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "bs247-rebuild-prompt.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Seo
        title="Rebuild prompt"
        description="Bs247 type platform ka poora architecture, endpoints aur build prompt — ek hi text me copy karne ke liye."
        path="/rebuild-prompt"
        noindex
      />

      <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6">
        <div className="neon-panel p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground neu-glow">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="font-heading text-lg font-semibold tracking-tight sm:text-xl">
                Full rebuild prompt
              </h1>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
                Poora platform ek text me: architecture, routes, endpoints, data model, unlock flow,
                bot, bridge, admin aur test checklist. Copy karke kisi bhi AI builder me paste karo.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => copy(FULL_PROMPT, -2)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.01]"
            >
              {copied === -2 ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied === -2 ? "Poora prompt copied" : "Poora prompt copy karo"}
            </button>
            <button
              type="button"
              onClick={download}
              className="inline-flex items-center gap-2 rounded-xl bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:text-primary"
            >
              <Download className="h-4 w-4" /> .txt download
            </button>
            <span className="text-[11px] text-muted-foreground">
              {PROMPT_SECTIONS.length} sections · {WORDS.toLocaleString("en-IN")} words
            </span>
          </div>
        </div>

        <div className="sticky top-2 z-10 mt-4 -mx-1 overflow-x-auto pb-1">
          <div className="flex gap-1.5 px-1">
            {PROMPT_SECTIONS.map((s, i) => (
              <a
                key={s.id}
                href={`#section-${i}`}
                className="shrink-0 rounded-full bg-card px-3 py-1.5 text-[11px] font-medium text-muted-foreground neu-soft transition-colors hover:text-primary"
              >
                {s.title.replace(/^\d+\.\s*/, "")}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {PROMPT_SECTIONS.map((s, i) => (
            <PromptSection
              key={s.id}
              index={i}
              title={s.title}
              body={s.body}
              copied={copied}
              onCopy={copy}
            />
          ))}
        </div>

        <p className="mt-6 rounded-2xl bg-card/60 p-4 text-[11.5px] leading-relaxed text-muted-foreground neu-inset">
          Note: is prompt me koi real key, token ya private API nahi hai. Jahan placeholder hai, wahan
          tumhari apni keys ya authorised provider details chahiye. Sirf apne licensed content aur
          apne channels ke liye hi ye setup use karo.
        </p>
      </div>
    </>
  );
}