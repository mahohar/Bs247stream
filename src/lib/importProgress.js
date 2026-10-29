// Chat-export import progress, per file, saved in the browser so an
// interrupted import can be continued after a reload or a closed tab.

const KEY = "chat_export_imports_v1";

function readAll() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (err) {
    return {};
  }
}

function writeAll(map) {
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch (err) {}
}

export function fileFingerprint(file) {
  return `${file.name}|${file.size}|${file.lastModified || 0}`;
}

export function getProgress(fingerprint) {
  if (!fingerprint) return null;
  return readAll()[fingerprint] || null;
}

export function saveProgress(fingerprint, data) {
  if (!fingerprint) return;
  const all = readAll();
  all[fingerprint] = { ...data, updated: Date.now() };
  writeAll(all);
}

export function clearProgress(fingerprint) {
  if (!fingerprint) return;
  const all = readAll();
  delete all[fingerprint];
  writeAll(all);
}

export function listIncomplete() {
  return Object.entries(readAll())
    .filter(([, v]) => v && Number(v.processed) > 0 && Number(v.processed) < Number(v.total))
    .map(([fingerprint, v]) => ({ fingerprint, ...v }));
}