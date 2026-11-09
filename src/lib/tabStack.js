// Tab stack memory — har tab ka last deep path yaad rakhta hai (session ke andar).
// Tab badalne par wahi page wapas khulta hai jahan se user gaya tha.
const KEY = "bs247_tab_stack_v1";

const ROOTS = ["/plex", "/files", "/stream"];

export function tabRoot(pathname = "") {
  return ROOTS.find((root) => pathname === root || pathname.startsWith(`${root}/`)) || null;
}

export function rememberTabPath(pathname = "") {
  const root = tabRoot(pathname);
  if (!root || pathname === root) return;
  try {
    const map = JSON.parse(sessionStorage.getItem(KEY) || "{}");
    map[root] = pathname;
    sessionStorage.setItem(KEY, JSON.stringify(map));
  } catch (e) {
    /* private mode */
  }
}

export function tabTarget(to, currentPath = "") {
  const active = tabRoot(currentPath);
  // Active tab dobara tap → section ke root par le jao
  if (to !== "/" && active === to) return to;
  try {
    const map = JSON.parse(sessionStorage.getItem(KEY) || "{}");
    const saved = map[to];
    if (saved && saved !== to) return saved;
  } catch (e) {
    /* ignore */
  }
  return to;
}