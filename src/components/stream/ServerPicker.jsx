import { Sparkles } from "lucide-react";
import { SERVERS, SERVER_CATEGORIES, serversFor } from "@/lib/streamServers";

export default function ServerPicker({ category, onCategory, active, onActive }) {
  const list = serversFor(category);

  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">Choose a server</h2>
        <p className="text-[11px] text-slate-500 mt-0.5">Servers with the fewest ads are listed first.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {SERVER_CATEGORIES.map((c) => {
          const on = c === category;
          const count = SERVERS.filter((s) => s.cat === c).length;
          return (
            <button
              key={c}
              onClick={() => onCategory(c)}
              className={`shrink-0 px-3.5 h-8 rounded-full text-[11px] font-bold uppercase tracking-wide border transition-colors ${
                on
                  ? "bg-sky-500 text-white border-sky-500"
                  : "border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600"
              }`}
            >
              {c} · {count}
            </button>
          );
        })}
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-2 [scrollbar-width:thin]">
        {list.map((s, i) => {
          const on = i === active;
          return (
            <button
              key={s.n}
              onClick={() => onActive(i)}
              className={`relative shrink-0 min-w-[130px] rounded-xl px-4 py-3 text-left border transition-colors ${
                on
                  ? "bg-sky-500/15 border-sky-500/70"
                  : "border-slate-800 bg-slate-900/50 hover:border-slate-600"
              }`}
            >
              <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Server {i + 1}{s.ads <= 2 ? " · Ad-light" : ""}
              </span>
              <span className={`block text-sm font-semibold mt-0.5 ${on ? "text-sky-300" : "text-slate-200"}`}>{s.n}</span>
              <span className="block text-[11px] text-slate-500">{s.tag}</span>
              {s.recommended && (
                <span className="absolute -top-2 -right-1.5 inline-flex items-center gap-0.5 text-[8px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 text-white">
                  <Sparkles className="w-2.5 h-2.5" /> Best
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}