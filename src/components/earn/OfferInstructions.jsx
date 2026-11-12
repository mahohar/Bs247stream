import { AlertTriangle, MousePointerClick, Timer } from "lucide-react";
import { cn } from "@/lib/utils";

export default function OfferInstructions({ seconds = 30, className }) {
  return (
    <div className={cn("rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3", className)}>
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
        <AlertTriangle className="h-3 w-3" /> Read this first
      </p>
      <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-amber-100/90">
        <li>
          <strong>1.</strong> Tap <strong>Open offer</strong> — the sponsor page opens in a new tab.
        </li>
        <li className="flex gap-1.5">
          <Timer className="mt-0.5 h-3 w-3 shrink-0" />
          <span>
            Stay on that page for at least <strong>{seconds} seconds</strong>. Closing it early means the click
            does not count.
          </span>
        </li>
        <li className="flex gap-1.5">
          <MousePointerClick className="mt-0.5 h-3 w-3 shrink-0" />
          <span>
            You must <strong>tap or click inside that opened page</strong> at least once (scroll counts as a
            touch, a tap on the page counts as a click). Without a real click there, your credit is not counted.
          </span>
        </li>
        <li>
          <strong>2.</strong> Come back here and press <strong>Claim credit</strong>. Each offer can be claimed
          only once per hour, so use different offers for more credits.
        </li>
      </ul>
    </div>
  );
}