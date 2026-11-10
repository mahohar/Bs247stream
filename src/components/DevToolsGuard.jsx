import { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";

// Browser-level deterrence: right-click menu, view-source aur devtools shortcuts
// block hote hain, aur devtools khula pakde jaane par ek blocking overlay dikhta hai.
// Note: ye rok 100% nahi ho sakti — browser ke andar se devtools band nahi kiye ja sakte,
// sirf shortcuts/menu block hote hain aur panel khula hone par site hide ho jaati hai.

const BLOCKED_KEYS = new Set(["F12"]);
const BLOCKED_COMBOS = ["i", "j", "c", "k", "u", "s"];

function isDevtoolsOpen() {
  // Touch devices (mobile browsers) me toolbar height ki wajah se false positives aate hain
  if (window.matchMedia("(pointer: coarse)").matches) return false;
  const heightGap = window.outerHeight - window.innerHeight;
  const widthGap = window.outerWidth - window.innerWidth;
  return heightGap > 180 || widthGap > 180;
}

export default function DevToolsGuard() {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const onContextMenu = (e) => e.preventDefault();

    const onKeyDown = (e) => {
      if (BLOCKED_KEYS.has(e.key)) {
        e.preventDefault();
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.shiftKey && BLOCKED_COMBOS.includes(e.key.toLowerCase())) {
        e.preventDefault();
        return;
      }
      if (mod && ["u", "s"].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("keydown", onKeyDown);

    const check = () => setBlocked(isDevtoolsOpen());
    check();
    const timer = window.setInterval(check, 1200);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("keydown", onKeyDown);
      window.clearInterval(timer);
    };
  }, []);

  if (!blocked) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-3 bg-background px-6 text-center"
      onContextMenu={(e) => e.preventDefault()}
    >
      <ShieldAlert className="h-9 w-9 text-primary" />
      <p className="font-heading text-lg font-semibold">Developer tools detected</p>
      <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
        Please close the developer tools panel to continue using Bs247.
      </p>
    </div>
  );
}