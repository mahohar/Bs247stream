import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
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

  const toggle = async () => {
    setBusy(true);
    try {
      const next = await toggleWatchlist({ mediaType, mediaId, title, posterPath, voteAverage, releaseDate });
      setSaved(next);
    } catch (e) {}
    setBusy(false);
  };

  return (
    <button
      onClick={toggle}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
        saved
          ? "border-sky-500/60 bg-sky-500/15 text-sky-300"
          : "border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
      }`}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : saved ? (
        <BookmarkCheck className="w-3.5 h-3.5" />
      ) : (
        <Bookmark className="w-3.5 h-3.5" />
      )}
      {saved ? "In My List" : "Save to My List"}
    </button>
  );
}