import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { img } from "@/lib/tmdbClient";

export default function OttTile({ provider }) {
  return (
    <Link
      to={`/plex/ott/${provider.id}`}
      className="group flex flex-col items-center gap-2 rounded-2xl border border-white/[0.08] bg-card/60 p-3 text-center transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-neon"
    >
      <Image
        src={img(provider.logo_path, "w185")}
        alt={provider.name}
        loading="lazy"
        className="h-14 w-14 rounded-xl object-cover"
      />
      <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-foreground/90 transition-colors group-hover:text-primary">
        {provider.name}
      </span>
    </Link>
  );
}