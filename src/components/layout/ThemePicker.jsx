import { Moon, Sun, Smartphone } from "lucide-react";
import { useTheme } from "@/lib/theme";

const systemLabel = (resolved) => (resolved === "day" ? "light" : "dark");

const OPTIONS = [
  { key: "night", label: "Night", icon: Moon },
  { key: "day", label: "Day", icon: Sun },
  { key: "auto", label: "Auto", icon: Smartphone },
];

export default function ThemePicker() {
  const { mode, resolved, setMode } = useTheme();

  return (
    <div className="border-t border-white/[0.06] px-3 pt-3">
      <p className="px-1 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">
        Theme
      </p>
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.04] p-1 neu-inset">
        {OPTIONS.map((option) => {
          const active = mode === option.key;
          const Icon = option.icon;
          return (
            <button
              key={option.key}
              type="button"
              onClick={() => setMode(option.key)}
              aria-pressed={active}
              className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] font-semibold transition-colors ${
                active
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {option.label}
            </button>
          );
        })}
      </div>
      <p className="px-1 pt-2 text-[10px] leading-relaxed text-muted-foreground/70">
        {mode === "auto"
          ? `Auto is on — your device is ${systemLabel(resolved)}, so Bs247 shows ${resolved === "day" ? "Day" : "Night"}.`
          : "Night is the default Bs247 look. Auto follows your device setting."}
      </p>
    </div>
  );
}