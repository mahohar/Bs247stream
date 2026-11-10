import { createContext, useContext, useEffect, useMemo, useState } from "react";

const KEY = "bs247_theme";
const THEME_COLOR = { night: "#1a1d26", day: "#eef1f6" };

const ThemeContext = createContext({ mode: "night", resolved: "night", setMode: () => {} });

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(() => {
    try {
      return localStorage.getItem(KEY) || "night";
    } catch (e) {
      return "night";
    }
  });
  const [systemDark, setSystemDark] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return true;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e) => setSystemDark(e.matches);
    media.addEventListener ? media.addEventListener("change", onChange) : media.addListener(onChange);
    return () => {
      media.removeEventListener ? media.removeEventListener("change", onChange) : media.removeListener(onChange);
    };
  }, []);

  const resolved = mode === "auto" ? (systemDark ? "night" : "day") : mode;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", resolved === "day");
    root.classList.toggle("dark", resolved !== "day");
    root.style.colorScheme = resolved === "day" ? "light" : "dark";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", THEME_COLOR[resolved] || THEME_COLOR.night);
  }, [resolved]);

  const value = useMemo(
    () => ({
      mode,
      resolved,
      setMode: (next) => {
        setModeState(next);
        try {
          localStorage.setItem(KEY, next);
        } catch (e) {}
      },
    }),
    [mode, resolved]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);