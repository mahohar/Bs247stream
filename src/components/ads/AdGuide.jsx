import { Info, Smartphone } from "lucide-react";

// Adsterra / AdMob guidance card for the ad management page
export default function AdGuide() {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
      <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
        <Info className="h-4 w-4 text-sky-400" /> How Adsterra codes work
      </h2>
      <ol className="mt-3 space-y-1.5 text-[11px] leading-relaxed text-slate-400">
        <li>1. Adsterra dashboard → Websites → create a Banner / Native Banner ad unit (e.g. 300×250 or 728×90).</li>
        <li>2. Copy the whole code block (the atOptions script plus the invoke.js script).</li>
        <li>3. Below, switch the ad type to "Ad code", paste it and set the frame height to the unit height.</li>
        <li>4. Pick the placement where it should show. It renders inside an isolated frame, so it cannot break the page.</li>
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