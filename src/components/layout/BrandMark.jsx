import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";

export const BRAND_LOGO =
  "https://media.base44.com/images/public/6adcf6f9060335d3af83a6b6/f848ab550_generated_image.png";

export default function BrandMark({ to = "/", compact = false, onClick, className = "" }) {
  return (
    <Link to={to} onClick={onClick} className={`flex shrink-0 items-center gap-2.5 ${className}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl neu-soft">
        <Image src={BRAND_LOGO} alt="Bs247" fittingType="fill" className="h-9 w-9" />
      </span>
      {!compact && (
        <span className="font-heading text-[15px] font-semibold tracking-tight">Bs247</span>
      )}
    </Link>
  );
}