import { AlertTriangle, ExternalLink } from "lucide-react";

export default function OfferTimeWarning({ url, secondsLeft }) {
  if (!url) return null;
  return (
    <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3">
      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
        <AlertTriangle className="h-3.5 w-3.5" /> Only {secondsLeft}s left — finish the offer
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-amber-200/90">
        Stay on the offer page for the time it asks for. Click the link below to open the page again, click the
        ad there, and complete the process.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-[11px] font-semibold text-amber-950"
      >
        <ExternalLink className="h-3.5 w-3.5" /> Open offer link
      </a>
      <p className="mt-2 break-all font-mono text-[10px] leading-relaxed text-amber-200/70">{url}</p>
      <p className="mt-2 text-[11px] font-semibold leading-relaxed text-amber-200">
        Strict: the offer must be completed. Without completing it there is no credit and the claim is rejected.
      </p>
    </div>
  );
}