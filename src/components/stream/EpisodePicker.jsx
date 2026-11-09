import { useState } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

export default function EpisodePicker({ seasons, season, onSeason, episodes, episode, onEpisode, loading }) {
  const [open, setOpen] = useState(false);
  const list = seasons || [];

  return (
    <section className="space-y-3 select-none">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Episodes</h2>
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground"
            >
              Season {season || list[0]?.season_number || 1}
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
          </DrawerTrigger>
          <DrawerContent className="pb-[env(safe-area-inset-bottom)]">
            <DrawerHeader className="text-left">
              <DrawerTitle>Select season</DrawerTitle>
            </DrawerHeader>
            <div className="max-h-[55vh] overflow-y-auto px-3 pb-4">
              {list.map((s) => {
                const active = s.season_number === season;
                return (
                  <button
                    key={s.season_number}
                    type="button"
                    onClick={() => {
                      onSeason(s.season_number);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold ${
                      active ? "bg-primary/15 text-primary" : "text-foreground hover:bg-white/[0.04]"
                    }`}
                  >
                    <span>Season {s.season_number}</span>
                    {active && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </DrawerContent>
        </Drawer>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin" /> Episodes load ho rahe hain…</div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(episodes || []).map((ep) => {
            const on = ep.episode_number === episode;
            return (
              <button
                key={ep.episode_number}
                onClick={() => onEpisode(ep.episode_number)}
                title={ep.name}
                className={`h-10 min-w-[42px] px-3 rounded-lg text-sm font-semibold border transition-colors ${
                  on
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border text-foreground/80 hover:border-primary/40"
                }`}
              >
                {ep.episode_number}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}