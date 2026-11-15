import { useCallback, useEffect, useState } from "react";

// Theater (cinema) mode — player page ke andar hi poori screen le leta hai.
// iOS par iframe ke liye native fullscreen nahi milta, wahan ye kaam aata hai.
export default function useTheaterMode() {
  const [theater, setTheater] = useState(false);

  useEffect(() => {
    if (!theater) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setTheater(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [theater]);

  const toggleTheater = useCallback(() => setTheater((v) => !v), []);

  return { theater, toggleTheater };
}