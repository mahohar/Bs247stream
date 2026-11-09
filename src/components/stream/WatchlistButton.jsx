import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { isWatchlisted, toggleWatchlist } from "@/lib/watchStore";

export default function WatchlistButton({ mediaType, mediaId, title, posterPath, voteAverage, releaseDate }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !mediaId) return;
    isWatchlisted(mediaType, mediaId).then(setSaved).catch(() => {});
  }, [user, mediaType, mediaId]);

  if (!user) {
    return (
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-slate-600 hover:text-white transition-colors"
      >
        <Bookmark className="w-3.5 h-3.5" /> Save to My List
      </Link>
    );
  }

  // Optimistic — UI turant badalta hai, agar save fail ho to wapas palat jata hai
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