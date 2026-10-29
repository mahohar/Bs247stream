import { Image } from "@/components/ui/image";

// Ek ad banner slot — Adsterra banner ya custom image banner
export default function BannerSlot({ banner, label = "Advertisement", className = "" }) {
  const frame = "relative block w-full overflow-hidden rounded-xl border border-stone-300 bg-stone-100";

  if (!banner || !banner.image_url) {
    return (
      <div className={`${frame} border-dashed flex items-center justify-center min-h-[92px] ${className}`}>
        <span className="text-[11px] uppercase tracking-[0.2em] text-stone-400">Ad space</span>
      </div>
    );
  }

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