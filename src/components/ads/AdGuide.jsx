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
        <li>2. Paste the complete original ad code. For a format preset, use both the unit key and the exact provider script URL; native units cannot be generated from a key alone.</li>
        <li>3. Banner width and height are detected automatically. Wide banners scale proportionally on phones; native content resizes when its layout changes.</li>
        <li>4. Header ads stay at the top. Footer ads stay below the page content, above the mobile navigation clearance. Empty placements stay empty, with no ads borrowed from another slot.</li>
        <li>5. Use Preview ad to inspect your unit without adding a site counter. The provider may still count preview traffic. Network availability and approved domains also affect delivery.</li>
        <li>6. Adsterra banners use a slot-scoped async loader inside an isolated frame, so their content cannot move into the header. Empty frames do not count as rendered ads. This site currently tracks ad visits without asking for visitor consent.</li>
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