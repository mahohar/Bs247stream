import { FileText, Film, Music, Image as ImageIcon, Lock, Loader2 } from "lucide-react";

function kindOf(name, media) {
  const n = String(name || "").toLowerCase();
  const m = String(media || "").toLowerCase();
  if (m.includes("video") || /\.(mp4|mkv|webm|mov|avi|m4v|ts|3gp)$/.test(n)) return { label: "Video", Icon: Film };
  if (m.includes("audio") || /\.(mp3|m4a|m4b|flac|wav|aac|ogg)$/.test(n)) return { label: "Audio", Icon: Music };
  if (m.includes("image") || /\.(jpg|jpeg|png|webp|gif)$/.test(n)) return { label: "Image", Icon: ImageIcon };
  if (/\.(pdf|epub|zip|rar|7z)$/.test(n)) return { label: n.replace(/^.*\./, "").toUpperCase(), Icon: FileText };
  return { label: "File", Icon: FileText };
}

export default function FileCard({ item, busy, onUnlock }) {
  const { label, Icon } = kindOf(item.file_name, item.media_type);

  return (
    <div className="group flex select-none items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 transition-colors hover:border-primary/35 hover:bg-white/[0.05] sm:gap-4 sm:p-4">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/25 to-accent/25 text-primary sm:h-11 sm:w-11">
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 break-words text-[13px] font-semibold leading-snug text-foreground sm:text-sm">
          {item.file_name}
        </p>
        <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
      </div>

      <button
        onClick={() => onUnlock(item)}
        disabled={busy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-3.5 py-2 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.03] disabled:opacity-60 sm:px-4"
      >
        {busy ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> <span className="hidden sm:inline">Opening…</span>
          </>
        ) : (
          <>
            <Lock className="h-3.5 w-3.5" /> Unlock
          </>
        )}
      </button>
    </div>
  );
}