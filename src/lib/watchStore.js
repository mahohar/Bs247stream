import { base44 } from "@/api/base44Client";

// Continue watching + My List — sab kuch user ke apne records par (RLS owner-only)

export async function getProgress(mediaType, mediaId) {
  const page = await base44.entities.WatchProgress.filter(
    { media_type: mediaType, media_id: String(mediaId) },
    { sort: "-updated_date", limit: 1 }
  );
  return (page.items || [])[0] || null;
}

export async function saveProgress({ mediaType, mediaId, title, posterPath, season = 1, episode = 1, episodeName = "" }) {
  const payload = {
    media_type: mediaType,
    media_id: String(mediaId),
    title,
    poster_path: posterPath || "",
    season,
    episode,
    episode_name: episodeName || "",
  };
  const existing = await getProgress(mediaType, mediaId);
  if (existing) return base44.entities.WatchProgress.update(existing.id, payload);
  return base44.entities.WatchProgress.create(payload);
}

export async function listContinueWatching(limit = 12) {
  const page = await base44.entities.WatchProgress.list({ sort: "-updated_date", limit });
  return page.items || [];
}

export async function listWatchlist(limit = 24) {
  const page = await base44.entities.Watchlist.list({ sort: "-created_date", limit });
  return page.items || [];
}

export async function isWatchlisted(mediaType, mediaId) {
  const page = await base44.entities.Watchlist.filter(
    { media_type: mediaType, media_id: String(mediaId) },
    { limit: 1 }
  );
  return (page.items || []).length > 0;
}

export async function toggleWatchlist({ mediaType, mediaId, title, posterPath, voteAverage, releaseDate }) {
  const page = await base44.entities.Watchlist.filter(
    { media_type: mediaType, media_id: String(mediaId) },
    { limit: 1 }
  );
  const existing = (page.items || [])[0];
  if (existing) {
    await base44.entities.Watchlist.delete(existing.id);
    return false;
  }
  await base44.entities.Watchlist.create({
    media_type: mediaType,
    media_id: String(mediaId),
    title,
    poster_path: posterPath || "",
    vote_average: Number(voteAverage) || 0,
    release_date: releaseDate || "",
  });
  return true;
}