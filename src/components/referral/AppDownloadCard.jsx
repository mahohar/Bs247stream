import { useState } from "react";
import { Download, Copy, Check, Share2 } from "lucide-react";
import { maskedShareUrl } from "@/lib/shareLink";

// Android app download + apna referral code copy/share karne ka card
export default function AppDownloadCard({ appUrl = "", code = "" }) {
  const [copied, setCopied] = useState(false);

  const flash = () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      flash();
    } catch (e) {}
  };

  const share = async () => {
    const link = await maskedShareUrl(`/stream?ref=${code}`);
    const text = `Mera referral code: ${code}. App download karo, code daalo aur free unlock pao.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "bs247", text, url: link });
        return;
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${link}`);
      flash();
    } catch (e) {}
  };

  return (
    <section className="neon-panel p-5">
      <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        <Download className="h-3 w-3 text-primary" /> Android app
      </p>

      {appUrl ? (
        <a
          href={appUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
        >
          <Download className="h-4 w-4" /> App download karo
        </a>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3.5 py-3 text-center text-[11px] leading-relaxed text-muted-foreground">
          Install link abhi set nahi hua. Neeche se code share karo, dost web app se bhi join kar sakte hain.
        </p>
      )}

      {code && (
        <div className="mt-3 flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 font-mono text-sm tracking-[0.12em] text-foreground">
            {code}
          </span>
          <button
            onClick={copy}
            aria-label="Copy referral code"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Code"}
          </button>
          <button
            onClick={share}
            aria-label="Share referral code"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
        </div>
      )}
    </section>
  );
}