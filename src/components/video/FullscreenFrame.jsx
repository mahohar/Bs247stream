import { useRef } from "react";
import { Maximize2, Minimize2, RotateCw } from "lucide-react";
import { useVideoFullscreen } from "@/hooks/useVideoFullscreen";

const btn =
  "grid h-8 w-8 place-items-center rounded-lg bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/85";

// Kisi bhi video/iframe ko fullscreen + rotate karne wala wrapper
export default function FullscreenFrame({ children, className = "", controlsClassName = "right-2 top-2" }) {
  const ref = useRef(null);
  const { full, toggle, rotate } = useVideoFullscreen(ref);

  return (
    <div ref={ref} className={`video-fs relative ${className}`}>
      {children}
      <div className={`absolute z-20 flex gap-1.5 ${controlsClassName}`}>
        <button type="button" onClick={rotate} className={btn} aria-label="Rotate video">
          <RotateCw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={toggle}
          className={btn}
          aria-label={full ? "Exit full screen" : "Full screen"}
        >
          {full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}