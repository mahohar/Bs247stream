import { useCallback, useEffect, useRef, useState } from "react";

export default function useOfferCountdown(initialSeconds = 0) {
  const initial = Math.max(0, Number(initialSeconds) || 0);
  const [left, setLeft] = useState(initial);
  const deadline = useRef(Date.now() + initial * 1000);
  const reset = useCallback((seconds) => {
    const value = Math.max(0, Number(seconds) || 0);
    deadline.current = Date.now() + value * 1000;
    setLeft(value);
  }, []);
  const running = left > 0;
  useEffect(() => {
    if (!running) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
    const timer = setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [running]);
  return [left, reset];
}