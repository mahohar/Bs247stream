import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Loader2 } from "lucide-react";

const THRESHOLD = 70;

/**
 * Swipe-down gesture at the top of the page: invalidates React Query caches and
 * re-runs the page's own loader. Desktop is untouched (touch events only).
 */
export default function PullToRefresh({ onRefresh, children }) {
  const queryClient = useQueryClient();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(null);
  const dragging = useRef(false);

  const onTouchStart = (e) => {
    if (refreshing || window.scrollY > 0) return;
    startY.current = e.touches[0].clientY;
    dragging.current = false;
  };

  const onTouchMove = (e) => {
    if (startY.current === null) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy <= 0) {
      dragging.current = false;
      setPull(0);
      return;
    }
    dragging.current = true;
    setPull(Math.min(THRESHOLD * 1.5, dy * 0.45));
  };

  const onTouchEnd = async () => {
    if (startY.current === null) return;
    startY.current = null;
    if (pull < THRESHOLD) {
      setPull(0);
      return;
    }
    setPull(THRESHOLD);
    setRefreshing(true);
    try {
      await queryClient.invalidateQueries();
      await onRefresh?.();
    } finally {
      setRefreshing(false);
      setPull(0);
    }
  };

  const active = pull > 0 || refreshing;

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      style={{
        transform: `translateY(${pull}px)`,
        transition: dragging.current ? "none" : "transform 0.2s ease",
      }}
    >
      <div className="pointer-events-none flex justify-center" aria-live="polite">
        <span
          className={`-mb-7 inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[11px] font-semibold text-muted-foreground neu-soft transition-opacity ${
            active ? "opacity-100" : "opacity-0"
          }`}
        >
          {refreshing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
          ) : (
            <ArrowDown
              className={`h-3.5 w-3.5 text-primary transition-transform ${pull >= THRESHOLD ? "rotate-180" : ""}`}
            />
          )}
          {refreshing ? "Refreshing…" : pull >= THRESHOLD ? "Release to refresh" : "Pull to refresh"}
        </span>
      </div>
      {children}
    </div>
  );
}