import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, Loader2, Play } from "lucide-react";
import { base44 } from "@/api/base44Client";
import WatchGate from "@/components/watch/WatchGate";
import TelegramStreamPlayer from "@/components/tv/TelegramStreamPlayer";

const LIMIT = 24;

function formatSize(bytes) {
  const n = Number(bytes) || 0;
  if (!n) return "";
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(2)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(0)} MB`;
  return `${Math.round(n / 1024)} KB`;
}

// Thumbnail (FrameGrabber): Telegram ke video thumbnail, bridge se signed URL par.
function Thumb({ src }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    return (
      <span className="grid h-full w-full place-items-center text-primary/60">
        <Play className="h-6 w-6" />
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-full w-full object-cover"
    />
  );
}

export default function TelegramTvBrowser({ query }) {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [channels, setChannels] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [chat, setChat] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const anchor = useRef(null);

  const selectedId = params.get("tg") || "";
  const selected = items.find((item) => item.id === selectedId) || (selectedId ? { id: selectedId, file_name: "Telegram video" } : null);
  const nextItem = selected ? items[items.findIndex((item) => item.id === selected.id) + 1] : null;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    base44.functions
      .invoke("telegramTv", { action: "list", query, chat_id: chat, limit: LIMIT })
      .then((res) => {
        if (!alive) return;
        const d = res.data || {};
        if (d.error) {
          setError(d.message || "Could not load the Telegram library.");
          setItems([]);
          setChannels([]);
          setCursor(null);
          return;
        }
        setItems(d.items || []);
        setChannels(d.channels || []);
        setCursor(d.next_cursor || null);
        setNote(d.message || "");
      })
      .catch(() => {
        if (alive) setError("Could not load the Telegram library right now.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [query, chat]);

  const loadMore = async () => {
    if (!cursor || more) return;
    setMore(true);
    try {
      const res = await base44.functions.invoke("telegramTv", { action: "list", query, chat_id: chat, limit: LIMIT, cursor });
      const d = res.data || {};
      setItems((prev) => [...prev, ...(d.items || []).filter((item) => !prev.some((p) => p.id === item.id))]);
      setCursor(d.next_cursor || null);
    } catch (e) {
      /* next page failed — keep what is loaded */
    } finally {
      setMore(false);
    }
  };

  const open = (item) => {
    const next = new URLSearchParams(params);
    next.set("tg", item.id);
    setParams(next, { replace: true });
    anchor.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="mt-5 space-y-3">
      <div ref={anchor} className="scroll-mt-24">
        {selected && (
          <WatchGate label={`Watch ${selected.file_name}`}>
            <TelegramStreamPlayer key={selected.id} item={selected} next={nextItem} onNext={nextItem ? () => open(nextItem) : undefined} />
          </WatchGate>
        )}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Videos from your connected Telegram channels play straight from Telegram in small chunks, so seeking, buffering and
        resume work without downloading the whole file.
      </p>

      {!!channels.length && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          <button
            type="button"
            onClick={() => setChat("")}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              chat === "" ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-primary"
            }`}
          >
            All channels
          </button>
          {channels.map((channel) => (
            <button
              key={channel.id}
              type="button"
              onClick={() => setChat(chat === channel.id ? "" : channel.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                chat === channel.id ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-primary"
              }`}
            >
              {channel.title}
              {!!channel.count && <span className="text-muted-foreground/60"> {channel.count}</span>}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : error ? (
        <p className="flex items-start gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center text-sm text-muted-foreground">
          {note || "No Telegram videos matched. Try another search."}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const on = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => open(item)}
                  className={`overflow-hidden rounded-2xl border text-left transition-colors ${
                    on ? "border-primary/60 bg-primary/10" : "border-white/[0.07] bg-white/[0.02] hover:border-primary/35"
                  }`}
                >
                  <span className="relative block aspect-video w-full overflow-hidden bg-secondary">
                    <Thumb src={item.thumb_url} />
                    {item.quality && (
                      <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white">
                        {item.quality}
                      </span>
                    )}
                    {item.size ? (
                      <span className="absolute bottom-1.5 right-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                        {formatSize(item.size)}
                      </span>
                    ) : null}
                    {on && (
                      <span className="absolute inset-0 grid place-items-center bg-primary/20">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-primary-foreground">
                          <Play className="h-4 w-4" />
                        </span>
                      </span>
                    )}
                  </span>
                  <span className="block px-3 py-2">
                    <span className="block truncate text-xs font-semibold text-foreground/90">{item.file_name}</span>
                    <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{item.channel}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {cursor && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={loadMore}
                disabled={more}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-xs font-semibold text-foreground/85 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-60"
              >
                {more && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Load more videos
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}