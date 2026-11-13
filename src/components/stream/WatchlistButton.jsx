import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { isWatchlisted, toggleWatchlist } from "@/lib/watchStore";

// My List browser me save hoti hai — login ki zarurat nahi.
export default function WatchlistButton({ mediaType, mediaId, title, posterPath, voteAverage, releaseDate }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!mediaId) return;
    isWatchlisted(mediaType, mediaId).then(setSaved).catch(() => {});
  }, [mediaType, mediaId]);

  // Optimistic — UI turant badalta hai, save fail ho to wapas palat jata hai
  const toggle = async () => {
    if (busy) return;
    const previous = saved;
    setSaved(!previous);
    setBusy(true);
    try {
      const next = await toggleWatchlist({ mediaType, mediaId, title, posterPath, voteAverage, releaseDate });
      setSaved(next);
    } catch (e) {
      setSaved(previous);
    }
    setBusy(false);
  };

  return (
    <button
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-80 ${
        saved
          ? "border-sky-500/60 bg-sky-500/15 text-sky-300"
          : "border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
      }`}
    >
      {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
      {saved ? "In My List" : "Save to My List"}
    </button>
  );
}