import { Link } from "react-router-dom";
import { Image } from "@/components/ui/image";
import { Film, Play } from "lucide-react";

export default function TeraBoxDataCard({ item, thumb }) {
  const imageUrl = item.thumbnail_url || thumb || "";
  return (
    <Link
      to={`/terabox?url=${encodeURIComponent(item.link)}`}
      className="group overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-foreground/40"
    >
      <div className="relative aspect-video bg-muted">
        {imageUrl ? (
          <Image src={imageUrl} alt={item.title} className="h-full w-full" fittingType="fill" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <Film className="h-6 w-6" />
          </div>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-6 w-6 text-white" />
        </span>
      </div>
      <div className="p-2.5">
        <p className="line-clamp-2 text-xs font-medium leading-snug">{item.title}</p>
        {item.size && <p className="mt-1 text-[10px] text-muted-foreground">{item.size}</p>}
      </div>
    </Link>
  );
}