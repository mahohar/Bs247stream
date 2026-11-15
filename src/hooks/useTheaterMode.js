import { useCallback, useEffect, useState } from "react";

// Theater (cinema) mode — player page ke andar hi poori screen le leta hai.
// iOS par iframe ke liye native fullscreen nahi milta, wahan ye kaam aata hai.
// Site ka header, tab bar aur back bar is mode me chhup jaate hain.
export default function useTheaterMode() {
  const [theater, setTheater] = useState(false);

  useEffect(() => {
    if (!theater) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("theater-open");

    const onKey = (e) => {
      if (e.key === "Escape") setTheater(false);
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
      document.body.classList.remove("theater-open");
    };
  }, [theater]);

  const toggleTheater = useCallback(() => setTheater((v) => !v), []);

  // Page chhodne par theater band ho jaye
  useEffect(() => () => document.body.classList.remove("theater-open"), []);

  return { theater, toggleTheater };
}