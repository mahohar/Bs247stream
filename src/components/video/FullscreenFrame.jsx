import { useRef } from "react";
import { Maximize2, Minimize2, MonitorPlay, RotateCw } from "lucide-react";
import { useVideoFullscreen } from "@/hooks/useVideoFullscreen";
import useTheaterMode from "@/hooks/useTheaterMode";
import useWakeLock from "@/hooks/useWakeLock";

const btn =
  "grid h-8 w-8 place-items-center rounded-lg bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/85";

// Kisi bhi video/iframe ko theater mode + fullscreen + rotate karne wala wrapper.
// Theater mode DOM ko hilata nahi — sirf container ko screen par faila deta hai,
// isliye video/iframe reload nahi hota aur playback wahin se chalta rehta hai.
export default function FullscreenFrame({ children, className = "", controlsClassName = "right-2 top-2" }) {
  const ref = useRef(null);
  const { full, toggle, rotate } = useVideoFullscreen(ref);
  const { theater, toggleTheater } = useTheaterMode();

  // Player screen par hai jab tak phone ki screen band na ho
  useWakeLock(true);

  return (
    <div
      ref={ref}
      className={
        theater
          ? "video-fs fixed inset-0 z-[95] flex flex-col items-center justify-center overflow-auto bg-black"
          : `video-fs relative ${className}`
      }
    >
      <div className={theater ? "w-full" : "contents"}>{children}</div>

      <div className={`absolute z-20 flex gap-1.5 ${controlsClassName}`}>
        <button
          type="button"
          onClick={toggleTheater}
          className={btn}
          aria-label={theater ? "Exit theater mode" : "Theater mode"}
        >
          {theater ? <Minimize2 className="h-4 w-4" /> : <MonitorPlay className="h-4 w-4" />}
        </button>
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