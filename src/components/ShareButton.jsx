import { useEffect, useState } from "react";
import { Share2, Check } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { maskedShareUrl } from "@/lib/shareLink";

// Ek hi compact share button — native share sheet, warna link copy
// Logged-in user ke saath apna referral code bhi jaata hai (free unlock credit milta hai)
export default function ShareButton({ path, title, className = "" }) {
  const [copied, setCopied] = useState(false);
  const [refCode, setRefCode] = useState("");

  useEffect(() => {
    base44.functions
      .invoke("referral", { action: "me" })
      .then((res) => {
        const d = res.data || {};
        if (d.logged_in && d.code) setRefCode(d.code);
      })
      .catch(() => {});
  }, []);

  const share = async () => {
    const target = refCode ? `${path}${path.includes("?") ? "&" : "?"}ref=${refCode}` : path;
    const url = await maskedShareUrl(target);
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      if (e?.name === "AbortError") return;
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-label="Share this page"
      className={`inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:text-primary sm:text-sm ${className}`}
    >
      {copied ? <Check className="h-4 w-4 text-primary" /> : <Share2 className="h-4 w-4" />}
      {copied ? "Link copied" : "Share"}
    </button>
  );
}