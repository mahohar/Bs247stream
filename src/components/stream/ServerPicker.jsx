import { Sparkles } from "lucide-react";
import { STREAMEX_SERVERS, LEGACY_SERVERS } from "@/lib/streamServers";

function ServerGrid({ title, hint, list, offset, active, onActive }) {
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        <span className="text-[11px] text-slate-500">{hint} · {list.length} servers</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((s, i) => {
          const index = offset + i;
          const on = index === active;
          return (
            <button
              key={s.n}
              onClick={() => onActive(index)}
              className={`relative rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                on
                  ? "bg-sky-500/15 border-sky-500/70"
                  : "border-slate-800 bg-slate-900/50 hover:border-slate-600"
              }`}
            >
              <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-500">
                Server {index + 1}{s.ads <= 2 ? " · Ad-light" : ""}
              </span>
              <span className={`mt-0.5 block truncate text-sm font-semibold ${on ? "text-sky-300" : "text-slate-200"}`}>
                {s.n}
              </span>
              <span className="block truncate text-[11px] text-slate-500">{s.tag}</span>
              {s.recommended && (
                <span className="absolute -top-2 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-500 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-white">
                  <Sparkles className="h-2.5 w-2.5" /> Best
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function ServerPicker({ active, onActive }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-base font-semibold">Choose a server</h2>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Sabhi servers ek saath neeche dikhe hain — StreamEx wale alag, purane wale alag.
        </p>
      </div>

      <ServerGrid
        title="StreamEx servers"
        hint="StreamEx ke apne"
        list={STREAMEX_SERVERS}
        offset={0}
        active={active}
        onActive={onActive}
      />

      <ServerGrid
        title="Other servers"
        hint="Purane servers"
        list={LEGACY_SERVERS}
        offset={STREAMEX_SERVERS.length}
        active={active}
        onActive={onActive}
      />
    </section>
  );
}