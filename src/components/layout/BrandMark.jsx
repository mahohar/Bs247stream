import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";

export const BRAND_LOGO =
  "https://media.base44.com/images/public/6adcf6f9060335d3af83a6b6/d4ed26b12_logo.png";

export default function BrandMark({ to = "/", compact = false, onClick, className = "" }) {
  return (
    <Link to={to} onClick={onClick} className={`flex shrink-0 items-center gap-2.5 ${className}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-card neu-soft">
        <Image src={BRAND_LOGO} alt="bs247" fittingType="fit" className="h-6 w-6" />
      </span>
      {!compact && (
        <span className="font-heading text-[15px] font-semibold tracking-tight">bs247</span>
      )}
    </Link>
  );
}