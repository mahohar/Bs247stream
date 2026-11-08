import { Image } from "@/components/ui/image";
import { Download, Star } from "lucide-react";

export default function DownloadCard({ item, unlocked, onOpen }) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]">
      <div className="relative">
        <Image src={item.cover} alt={item.title} className="aspect-[2/3] w-full object-cover" />
        <span className="absolute left-1.5 top-1.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
          {item.type === "series" ? "Series" : "Movie"}
        </span>
        {unlocked && (
          <span className="absolute right-1.5 top-1.5 rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-emerald-950">
            Unlocked
          </span>
        )}
      </div>
      <div className="p-2.5">
        <p className="line-clamp-2 text-[11px] font-semibold leading-snug sm:text-xs">{item.title}</p>
        <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{[item.year, item.meta].filter(Boolean).join(" · ")}</p>
        <button
          onClick={onOpen}
          className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-primary to-accent py-2 text-[11px] font-semibold text-primary-foreground"
        >
          {unlocked ? <Star className="h-3 w-3" /> : <Download className="h-3 w-3" />}
          {unlocked ? "Open links" : "Get links"}
        </button>
      </div>
    </div>
  );
}