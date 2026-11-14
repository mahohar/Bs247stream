import { useEffect } from "react";
import { Image } from "@/components/ui/image";
import AdCode from "@/components/ads/AdCode";
import { trackClick, trackImpression } from "@/lib/adTrack";

// Ek ad slot — Adsterra script/code, image banner, ya khaali (kuch nahi)
export default function BannerSlot({ banner, label = "Advertisement", className = "" }) {
  const frame = "relative block w-full overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]";
  const bannerId = banner?.id;

  // Stats ke liye one impression per session
  useEffect(() => {
    if (bannerId) trackImpression(bannerId);
  }, [bannerId]);

  if (!banner) return null;

  if (banner.mode === "code") {
    if (!banner.code) return null;
    return (
      <div className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] ${className}`}>
        <span className="pointer-events-none absolute left-2 top-1.5 z-10 rounded bg-black/50 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.18em] text-white/60">
          {label}
        </span>
        <div className="w-full px-1 pb-1 pt-5">
          <AdCode code={banner.code} height={banner.height} />
        </div>
      </div>
    );
  }

  if (!banner.image_url) return null;

  const content = (
    <>
      <Image
        src={banner.image_url}
        alt={banner.name || "Sponsor"}
        className="h-auto w-full block"
        fittingType="fill"
      />
      <span className="absolute left-2 top-1.5 rounded bg-black/50 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.18em] text-white/60">
        {label}
      </span>
    </>
  );

  if (!banner.target_url) {
    return <div className={`${frame} ${className}`}>{content}</div>;
  }

  return (
    <a
      href={banner.target_url}
      target="_blank"
      rel="noopener noreferrer sponsored"
      onClick={() => trackClick(banner.id)}
      className={`${frame} group ${className}`}
    >
      {content}
    </a>
  );
}