// Continue watching + My List — browser me hi save hote hain.
// Koi login nahi, isliye per-user entity ki jagah localStorage use hota hai.
const PROGRESS_KEY = "bs247_progress";
const WATCHLIST_KEY = "bs247_watchlist";

const mediaKey = (type, id) => `${type}:${id}`;

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch (e) {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // storage block ho to feature chupchaap skip ho jata hai
  }
}

const values = (map) =>
  Object.entries(map)
    .map(([key, item]) => ({ ...item, id: key, _saved: item._saved || 0 }))
    .sort((a, b) => b._saved - a._saved);

export async function getProgress(mediaType, mediaId) {
  const map = read(PROGRESS_KEY, {});
  return map[mediaKey(mediaType, mediaId)] || null;
}

export async function saveProgress({ mediaType, mediaId, title, posterPath, season = 1, episode = 1, episodeName = "" }) {
  const map = read(PROGRESS_KEY, {});
  map[mediaKey(mediaType, mediaId)] = {
    media_type: mediaType,
    media_id: String(mediaId),
    title,
    poster_path: posterPath || "",
    season,
    episode,
    episode_name: episodeName || "",
    _saved: Date.now(),
  };
  write(PROGRESS_KEY, map);
  return map[mediaKey(mediaType, mediaId)];
}

export async function listContinueWatching(limit = 12) {
  return values(read(PROGRESS_KEY, {})).slice(0, limit);
}

export async function listWatchlist(limit = 24) {
  return values(read(WATCHLIST_KEY, {})).slice(0, limit);
}

export async function isWatchlisted(mediaType, mediaId) {
  const map = read(WATCHLIST_KEY, {});
  return Boolean(map[mediaKey(mediaType, mediaId)]);
}

export async function toggleWatchlist({ mediaType, mediaId, title, posterPath, voteAverage, releaseDate }) {
  const map = read(WATCHLIST_KEY, {});
  const key = mediaKey(mediaType, mediaId);
  if (map[key]) {
    delete map[key];
    write(WATCHLIST_KEY, map);
    return false;
  }
  map[key] = {
    media_type: mediaType,
    media_id: String(mediaId),
    title,
    poster_path: posterPath || "",
    vote_average: voteAverage || 0,
    release_date: releaseDate || "",
    _saved: Date.now(),
  };
  write(WATCHLIST_KEY, map);
  return true;
}