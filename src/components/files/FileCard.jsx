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
    <div className="group flex items-center gap-3 sm:gap-4 rounded-2xl border border-stone-300 bg-white p-3 sm:p-4 transition-colors hover:border-stone-400">
      <div className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-xl bg-stone-900 flex items-center justify-center">
        <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-stone-50" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] sm:text-sm font-semibold leading-snug text-stone-900 line-clamp-2 break-words">
          {item.file_name}
        </p>
        <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-stone-500">{label}</p>
      </div>

      <button
        onClick={() => onUnlock(item)}
        disabled={busy}
        className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 sm:px-4 py-2 text-xs font-medium text-stone-50 hover:bg-stone-800 disabled:opacity-60 transition-colors"
      >
        {busy ? (
          <>
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> <span className="hidden sm:inline">Opening…</span>
          </>
        ) : (
          <>
            <Lock className="w-3.5 h-3.5" /> Unlock
          </>
        )}
      </button>
    </div>
  );
}