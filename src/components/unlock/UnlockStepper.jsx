import { Check } from "lucide-react";

const STEPS = [
  { key: "start", label: "Link" },
  { key: "stage1", label: "Stage 1" },
  { key: "stage2", label: "Stage 2" },
  { key: "done", label: "Download" },
];

// Unlock ka poora safar ek line me — user ko pata rahe kitna bacha hai
export default function UnlockStepper({ stage = 0, unlocked = false }) {
  const current = unlocked ? 3 : Math.min(2, stage);

  return (
    <div className="flex items-center gap-1.5">
      {STEPS.map((s, i) => {
        const done = i < current || (unlocked && i === 3);
        const active = i === current && !done;
        return (
          <div key={s.key} className="flex flex-1 flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <span
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${
                  done
                    ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
                    : active
                      ? "border-primary/60 bg-primary/15 text-primary"
                      : "border-white/12 bg-white/[0.04] text-muted-foreground"
                }`}
              >
                {done ? <Check className="h-3 w-3" /> : i + 1}
              </span>
              {i < STEPS.length - 1 && (
                <span className={`h-px flex-1 ${done ? "bg-emerald-400/40" : "bg-white/10"}`} />
              )}
            </div>
            <span
              className={`truncate text-[10px] font-semibold uppercase tracking-wide ${
                done ? "text-emerald-300" : active ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {s.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}