import { Loader2, Search } from "lucide-react";

export default function PlexSearchInput({ value, onChange, onSubmit, placeholder, busy, className = "" }) {
  return (
    <form onSubmit={onSubmit} className={`relative ${className}`}>
      <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder || "Search…"}
        className="w-full rounded-2xl border border-white/10 bg-white/[0.03] py-3 pl-11 pr-24 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/50"
      />
      <button
        type="submit"
        className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-2 text-xs font-semibold text-primary-foreground"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Search
      </button>
    </form>
  );
}