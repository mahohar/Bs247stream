import { useCallback } from "react";
import { Image } from "@/components/ui/image";
import AdCode from "@/components/ads/AdCode";
import { trackClick, trackImpression } from "@/lib/adTrack";

// Ek ad slot — Adsterra script/code, image banner, ya khaali (kuch nahi)
export default function BannerSlot({ banner, label = "Advertisement", className = "" }) {
  const frame = "relative block w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card/50";
  const bannerId = banner?.id;

  const reportReady = useCallback(() => {
    if (bannerId) trackImpression(bannerId);
  }, [bannerId]);

  if (!banner) return null;

  if (banner.mode === "code") {
    if (!banner.code) return null;
    return (
      <div className={`${frame} ${className}`}>
        <p className="px-2 py-1.5 text-[9px] uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
        <div className="w-full min-w-0 px-1 pb-1">
          <AdCode key={banner.id} code={banner.code} onReady={reportReady} />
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
        className="block h-auto w-full max-w-full"
        fittingType="fit"
        onLoad={reportReady}
        decoding="async"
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