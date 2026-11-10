import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const KEY = "bs247_theme";
const MODES = ["night", "day", "auto"];
const THEME_COLOR = { night: "#1a1d26", day: "#eef1f6" };

const ThemeContext = createContext({
  mode: "night",
  resolved: "night",
  systemDark: true,
  setMode: () => {},
});

// Purane/purane app me koi bhi anjaan value save ho (jaise "light"/"dark"),
// to theme hamesha night par atak jaati thi — ab sirf valid modes accept hote hain
function readStoredMode() {
  try {
    const saved = localStorage.getItem(KEY);
    return MODES.includes(saved) ? saved : "night";
  } catch (e) {
    return "night";
  }
}

function prefersDark() {
  try {
    return !!window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch (e) {
    return true;
  }
}

function applyTheme(resolved) {
  const root = document.documentElement;
  const day = resolved === "day";
  root.classList.toggle("light", day);
  root.classList.toggle("dark", !day);
  root.style.colorScheme = day ? "light" : "dark";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", day ? THEME_COLOR.day : THEME_COLOR.night);
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(readStoredMode);
  const [systemDark, setSystemDark] = useState(prefersDark);

  const resolved = mode === "auto" ? (systemDark ? "night" : "day") : mode;

  // Auto mode: device theme badalte hi update ho. Wrapped app / WebView me "change"
  // event kabhi nahi aata, isliye focus aur visibility par bhi dobara check karte hain.
  useEffect(() => {
    const media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const sync = () => setSystemDark(media ? media.matches : prefersDark());
    sync();
    if (media) {
      if (media.addEventListener) media.addEventListener("change", sync);
      else if (media.addListener) media.addListener(sync);
    }
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("focus", sync);
    return () => {
      if (media) {
        if (media.removeEventListener) media.removeEventListener("change", sync);
        else if (media.removeListener) media.removeListener(sync);
      }
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("focus", sync);
    };
  }, []);

  useEffect(() => {
    applyTheme(resolved);
  }, [resolved]);

  const setMode = useCallback((next) => {
    const value = MODES.includes(next) ? next : "night";
    setModeState(value);
    if (value === "auto") setSystemDark(prefersDark());
    try {
      localStorage.setItem(KEY, value);
    } catch (e) {}
  }, []);

  const value = useMemo(
    () => ({ mode, resolved, systemDark, setMode }),
    [mode, resolved, systemDark, setMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);