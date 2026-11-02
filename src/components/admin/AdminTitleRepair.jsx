import { useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, Play, Square, Zap } from "lucide-react";

// Server se TeraBox page block hai ("need verify"), isliye browser ke IP se relay ke through padhte hain
const RELAYS = [
  "https://api.allorigins.win/raw?url=",
  "https://api.codetabs.com/v1/proxy?quest=",
  "https://corsproxy.io/?url=",
];
let activeRelay = RELAYS[0];
const CONCURRENCY = 4;
const MAX_TRIES = 3;
const FETCH_BATCH = 24;

function cleanTitle(raw) {
  const name = String(raw || "").replace(/\s+/g, " ").trim();
  if (name.length < 2) return "";
  return name
    .replace(/\s*[-|]\s*(Share Files.*|Shared via.*|TeraBox.*|分享.*)$/i, "")
    .replace(/\.(mp4|mkv|avi|mov|webm|flv|m4v|ts|wmv|mpg|mpeg|3gp|m3u8)$/i, "")
    .slice(0, 300);
}

async function titleFromLink(link) {
  const order = [activeRelay, ...RELAYS.filter((r) => r !== activeRelay)];
  let lastError;
  for (const relay of order) {
    try {
      const res = await fetch(`${relay}${encodeURIComponent(link)}`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(String(res.status));
      const html = await res.text();
      const og = (html.match(/<meta[^>]+(?:property|name)=["']og:title["'][^>]+content=["']([^"']+)["']/i) || [])[1] || "";
      const tag = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "";
      const name = cleanTitle((og || tag).replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"'));
      if (name) {
        activeRelay = relay;
        return name;
      }
      throw new Error("no title");
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("relay failed");
}

export default function AdminTitleRepair() {
  const [running, setRunning] = useState(false);
  const [stats, setStats] = useState({ fixed: 0, failed: 0, checked: 0 });
  const [error, setError] = useState("");
  const runRef = useRef(false);

  const stop = () => {
    runRef.current = false;
    setRunning(false);
  };

  const start = async () => {
    if (runRef.current) return;
    runRef.current = true;
    setRunning(true);
    setError("");
    const counters = { fixed: 0, failed: 0, checked: 0 };
    setStats({ ...counters });

    try {
      while (runRef.current) {
        const page = await base44.entities.TeraBoxItem.filter(
          { title_real: { $ne: true }, title_failed: { $ne: true }, title_tries: { $lt: MAX_TRIES } },
          { sort: "created_date", limit: FETCH_BATCH }
        );
        const items = page.items || [];
        if (!items.length) break;

        const updates = [];
        let index = 0;
        const worker = async () => {
          while (index < items.length && runRef.current) {
            const item = items[index];
            index += 1;
            const tries = Number(item.title_tries || 0) + 1;
            try {
              const name = await titleFromLink(item.link);
              if (name) {
                updates.push({ id: item.id, title: name, search_key: name.toLowerCase(), title_real: true, title_failed: false });
                counters.fixed += 1;
              } else {
                updates.push({ id: item.id, title_tries: tries, title_failed: tries >= MAX_TRIES });
                counters.failed += 1;
              }
            } catch {
              updates.push({ id: item.id, title_tries: tries, title_failed: tries >= MAX_TRIES });
              counters.failed += 1;
            }
            counters.checked += 1;
            if (counters.checked % 4 === 0) setStats({ ...counters });
          }
        };
        await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, () => worker()));
        if (updates.length) await base44.entities.TeraBoxItem.bulkUpdate(updates);
        setStats({ ...counters });
      }
    } catch (e) {
      setError(e?.response?.data?.error || e.message || "Repair ruk gaya — dobara start karo.");
    }
    runRef.current = false;
    setRunning(false);
  };

  return (
    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-3">
      <h2 className="font-semibold flex items-center gap-2 text-sm sm:text-base">
        <Zap className="w-4 h-4 shrink-0 text-emerald-400" /> Fast repair (browser se)
      </h2>
      <p className="text-sm text-slate-400 leading-relaxed">
        TeraBox hamare server IP ko block karta hai ("need verify"), isliye background job dheere chalta hai. Ye mode aapke
        browser ke net se titles laata hai — bahut tez. Tab khula rakhna zaroori hai; band karne par ruk jata hai.
      </p>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-emerald-400">{stats.fixed.toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">is session me fix</div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-rose-400">{stats.failed.toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">fail</div>
        </div>
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-2 py-2">
          <div className="text-sm font-semibold text-slate-200">{stats.checked.toLocaleString("en-IN")}</div>
          <div className="text-[10px] text-slate-500">check kiye</div>
        </div>
      </div>

      <button
        onClick={running ? stop : start}
        className={`inline-flex items-center gap-2 text-sm font-medium rounded-xl px-4 py-2.5 ${running ? "border border-slate-700 text-slate-300 hover:border-slate-500" : "bg-gradient-to-r from-emerald-500 to-teal-500 text-white"}`}
      >
        {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
        {running ? "Band karo" : "Fast repair start karo"}
      </button>
      {running && <p className="text-[11px] text-emerald-400/80 flex items-center gap-1.5"><Square className="w-3 h-3" /> chal raha hai — tab khula rakho</p>}
      {error && <p className="text-sm text-rose-400">{error}</p>}
    </div>
  );
}