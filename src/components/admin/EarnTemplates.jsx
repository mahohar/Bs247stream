import { LayoutTemplate } from "lucide-react";
import { EARN_TEMPLATES } from "@/lib/earnTemplates";

export default function EarnTemplates({ activeId, onPick }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-card/60 p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <LayoutTemplate className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold">Offer templates</h2>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        Tap a template — it fills the form below with credits, visit seconds and lock time. Then paste your
        Adsterra link and save. Quick add also uses the selected template for every link.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {EARN_TEMPLATES.map((t) => {
          const active = t.id === activeId;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onPick(t)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                active
                  ? "border-primary/60 bg-primary/10"
                  : "border-white/10 bg-white/[0.03] hover:border-primary/40"
              }`}
            >
              <p className={`text-xs font-semibold ${active ? "text-primary" : "text-foreground"}`}>{t.label}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{t.hint}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}