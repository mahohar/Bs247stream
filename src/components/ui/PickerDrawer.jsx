import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

// Native <select> ki jagah mobile-friendly bottom drawer picker
export default function PickerDrawer({ title, value, options = [], onChange, className = "", placeholder }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => String(o.value) === String(value));

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <button type="button" className={`inline-flex max-w-[60vw] items-center gap-1.5 ${className}`}>
          <span className="truncate">{selected?.label || placeholder || title}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
        </button>
      </DrawerTrigger>
      <DrawerContent className="pb-[max(12px,env(safe-area-inset-bottom))]">
        <DrawerHeader className="text-left">
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        <div className="max-h-[60vh] overflow-y-auto px-3 pb-4">
          {options.length === 0 && (
            <p className="px-3.5 py-3 text-sm text-muted-foreground">Nothing to choose yet.</p>
          )}
          {options.map((o) => {
            const active = String(o.value) === String(value);
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold ${
                  active ? "bg-primary/15 text-primary" : "text-foreground hover:bg-white/[0.04]"
                }`}
              >
                <span className="truncate">{o.label}</span>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </DrawerContent>
    </Drawer>
  );
}