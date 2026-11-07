import { Image } from "@/components/ui/image";
import AdCode from "@/components/ads/AdCode";

// Ek ad slot — Adsterra script/code, image banner, ya khaali (kuch nahi)
export default function BannerSlot({ banner, label = "Advertisement", className = "" }) {
  const frame = "relative block w-full overflow-hidden rounded-xl border border-stone-300 bg-stone-100";

  if (!banner) return null;

  if (banner.mode === "code") {
    if (!banner.code) return null;
    return (
      <div className={`relative w-full overflow-hidden rounded-xl border border-stone-300 bg-stone-100 ${className}`}>
        <span className="absolute top-1.5 left-2 z-10 text-[9px] uppercase tracking-[0.18em] text-stone-500/80 bg-white/70 px-1.5 py-0.5 rounded">
          {label}
        </span>
        <AdCode code={banner.code} height={banner.height} />
      </div>
    );
  }

  if (!banner.image_url) return null;

  const content = (
    <>
      <Image
        src={banner.image_url}
        alt={banner.name || "Sponsor"}
        className="w-full h-auto block"
        fittingType="fill"
      />
      <span className="absolute top-1.5 left-2 text-[9px] uppercase tracking-[0.18em] text-stone-500/80 bg-white/70 px-1.5 py-0.5 rounded">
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
      className={`${frame} group ${className}`}
    >
      {content}
    </a>
  );
}