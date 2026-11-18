import { Loader2, Search, X } from "lucide-react";

export default function CineSearchBar({ value, onChange, onSubmit, onClear, busy }) {
  return (
    <form onSubmit={onSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Search a movie or series…"
          enterKeyHint="search"
          className="w-full rounded-2xl border border-white/10 bg-white/[0.03] py-3 pl-10 pr-10 text-base outline-none placeholder:text-muted-foreground/60 focus:border-primary/50 sm:text-sm"
        />
        {value && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <button
        type="submit"
        disabled={busy}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-gradient-to-r from-primary to-accent px-4 text-xs font-semibold text-primary-foreground disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        <span className="hidden sm:inline">Search</span>
      </button>
    </form>
  );
}