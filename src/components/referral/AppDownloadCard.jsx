import { useState } from "react";
import { Download, Copy, Check, Share2, Smartphone, Sparkles } from "lucide-react";

// Share message: sirf APK download link + referral code (site ka short link nahi)
function buildMessage(appUrl, code) {
  return [
    "🎬 Download the bs247 app and get free unlocks",
    appUrl ? `📥 Download: ${appUrl}` : "",
    code ? `🎟️ My referral code: ${code}` : "",
    code ? "Enter this code in the app to unlock for free." : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export default function AppDownloadCard({ appUrl = "", code = "" }) {
  const [copied, setCopied] = useState("");

  const flash = (key) => {
    setCopied(key);
    window.setTimeout(() => setCopied(""), 1800);
  };

  const copyText = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      flash(key);
    } catch (e) {}
  };

  const share = async () => {
    const message = buildMessage(appUrl, code);
    if (navigator.share) {
      try {
        await navigator.share({ title: "bs247 app", text: message });
        return;
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }
    copyText(message, "msg");
  };

  return (
    <section className="neon-panel overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-white/[0.02] px-5 py-3">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground">
          <Smartphone className="h-3.5 w-3.5 text-primary" /> Android app
        </p>
        <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary">
          <Sparkles className="h-2.5 w-2.5" /> Free unlock
        </span>
      </div>

      <div className="p-5">
        {code && (
          <div className="rounded-2xl border border-primary/25 bg-primary/[0.06] p-3.5 neu-inset">
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Your referral code</p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-mono text-xl font-semibold tracking-[0.16em] text-primary">
                {code}
              </span>
              <button
                onClick={() => copyText(code, "code")}
                aria-label="Copy referral code"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-[11px] font-semibold text-foreground/85 transition-colors hover:border-primary/40 hover:text-primary"
              >
                {copied === "code" ? <Check className="h-3.5 w-3.5 text-primary" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === "code" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}

        {appUrl ? (
          <a
            href={appUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02]"
          >
            <Download className="h-4 w-4" /> Download the app
          </a>
        ) : (
          <p className="mt-3 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3.5 py-3 text-center text-[11px] leading-relaxed text-muted-foreground">
            The install link will appear here as soon as it is set in the admin panel.
          </p>
        )}

        <button
          onClick={share}
          disabled={!code}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-foreground/85 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
        >
          {copied === "msg" ? <Check className="h-4 w-4 text-primary" /> : <Share2 className="h-4 w-4" />}
          {copied === "msg" ? "Message copied" : "Share download link + code"}
        </button>

        <ol className="mt-3.5 space-y-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <li className="flex gap-2">
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary">1</span>
            Your friend downloads the app
          </li>
          <li className="flex gap-2">
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary">2</span>
            They open it and enter your code
          </li>
          <li className="flex gap-2">
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary/15 text-[9px] font-bold text-primary">3</span>
            You get the credit on their first unlock
          </li>
        </ol>
      </div>
    </section>
  );
}