import { AlertTriangle, ExternalLink } from "lucide-react";

export default function OfferTimeWarning({ url, secondsLeft }) {
  if (!url) return null;
  return (
    <div className="mt-3 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3">
      <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
        <AlertTriangle className="h-3.5 w-3.5" /> Sirf {secondsLeft}s bache — offer complete karein
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-amber-200/90">
        Offer link par diye gaye time tak us page par bane rahein. Neeche wale link par click karke page kholein,
        ad par click karein aur process poora karein.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-[11px] font-semibold text-amber-950"
      >
        <ExternalLink className="h-3.5 w-3.5" /> Offer link kholein
      </a>
      <p className="mt-2 break-all font-mono text-[10px] leading-relaxed text-amber-200/70">{url}</p>
      <p className="mt-2 text-[11px] font-semibold leading-relaxed text-amber-200">
        Strict: offer complete karna anivarya hai. Complete kiye bina credit nahi milega aur claim reject ho jayega.
      </p>
    </div>
  );
}