import { Info, Smartphone } from "lucide-react";

// Adsterra / AdMob guidance card for the ad management page
export default function AdGuide() {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
        <Info className="h-4 w-4 text-sky-400" /> How Adsterra codes work
      </h2>
      <ol className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-slate-400">
        <li>1. Adsterra dashboard → Websites → create a Banner / Native Banner ad unit.</li>
        <li>2. Below, set the ad type to "Ad code" and pick a format — the size and the full code are filled in automatically, just paste your Adsterra key.</li>
        <li>3. Frame height is automatic and responsive: the ad shrinks to fit phones and no px value is needed.</li>
        <li>4. Placement "All pages" shows it everywhere; any other placement shows it on that spot. If a spot has no ad, an enabled ad is picked automatically, so no slot stays empty.</li>
        <li>5. The code renders inside an isolated frame, so a bad ad can never break the page.</li>
      </ol>
      <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
          <Smartphone className="h-3.5 w-3.5 text-slate-400" /> AdMob
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
          AdMob only serves ads inside a native Android / iOS app through its mobile SDK. It has no web SDK, so
          it cannot load on this website and a web page cannot display AdMob ads. For web traffic use Adsterra
          banner codes here plus your Adsterra direct links in the unlock stages; for app traffic AdMob has to
          be added inside the native app build itself.
        </p>
      </div>
    </div>
  );
}