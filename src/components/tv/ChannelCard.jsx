import { Image } from "@/components/ui/image";
import { Tv } from "lucide-react";

export default function ChannelCard({ channel, active, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(channel)}
      className={`group flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-colors ${
        active
          ? "border-primary/50 bg-primary/10"
          : "border-white/[0.07] bg-white/[0.03] hover:border-primary/35 hover:bg-white/[0.05]"
      }`}
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-black/40">
        {channel.logo ? (
          <Image
            src={channel.logo}
            alt={channel.name}
            fittingType="fit"
            className="h-11 w-11"
          />
        ) : (
          <Tv className="h-4 w-4 text-muted-foreground" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold leading-tight">{channel.name}</span>
        <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
          {(channel.group || "Live TV").split(";").join(" · ")}
        </span>
        {channel.checkedAt && <span className="mt-1 block text-[10px] text-primary">Media response checked</span>}
      </span>
    </button>
  );
}