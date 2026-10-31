import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Search, Loader2, Sparkles, Send, ChevronLeft, ChevronRight, Info, FolderOpen } from "lucide-react";
import FileCard from "@/components/files/FileCard";

const EMPTY = { items: [], total: 0, all_total: 0, page: 1, pages: 1, langs: [] };

export default function Files() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const pageNo = Math.max(1, Number(params.get("page")) || 1);
  const lang = params.get("lang") || "all";

  const [text, setText] = useState(query);
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [botUsername, setBotUsername] = useState("");

  useEffect(() => { setText(query); }, [query]);

  useEffect(() => {
    base44.functions.invoke("siteInfo", {}).then((res) => {
      if (res.data?.bot_username) setBotUsername(res.data.bot_username);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!query.trim()) { setData(EMPTY); setError(""); return; }
    let cancelled = false;
    setLoading(true);
    setError("");
    base44.functions
      .invoke("fileSearch", { query: query.trim(), page: pageNo, lang })
      .then((res) => {
        if (cancelled) return;
        const d = res.data || {};
        if (d.error) setError("Search nahi chala. Thodi der baad try karo.");
        else setData({
          items: d.items || [],
          total: d.total || 0,
          all_total: d.all_total || 0,
          page: d.page || 1,
          pages: d.pages || 1,
          langs: d.langs || [],
        });
      })
      .catch(() => { if (!cancelled) setError("Search nahi chala. Thodi der baad try karo."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [query, pageNo, lang]);

  const apply = (next) => {
    const p = new URLSearchParams();
    if (next.q) p.set("q", next.q);
    if (next.lang && next.lang !== "all") p.set("lang", next.lang);
    if (next.page && next.page > 1) p.set("page", String(next.page));
    setParams(p);
  };

  const submit = (e) => {
    e.preventDefault();
    apply({ q: text.trim() });
  };

  const unlock = async (item) => {
    setBusyId(item.id);
    try {
      const res = await base44.functions.invoke("fileUnlock", { file_index_id: item.id });
      const d = res.data || {};
      if (d.token) navigate(`/unlock?token=${d.token}`);
      else setError(d.error === "not_configured" ? "Bot setup adhura hai — admin se poochho." : "Unlock link nahi bana. Dobara try karo.");
    } catch (e) {
      setError("Unlock link nahi bana. Dobara try karo.");
    }
    setBusyId("");
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-5 border-b border-stone-200">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-stone-900 text-stone-50 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="font-semibold tracking-tight text-[15px]">TeleFilter</span>
          </Link>
          <nav className="flex items-center gap-1.5 sm:gap-2 text-sm">
            <Link to="/stream" className="px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition-colors">
              Stream
            </Link>
            <Link to="/blog" className="hidden sm:inline-flex px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition-colors">
              Blog
            </Link>
            <a
              href={botUsername ? `https://t.me/${botUsername}` : "/"}
              target={botUsername ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-stone-50 rounded-full px-4 py-2 font-medium transition-colors"
            >
              <Send className="w-3.5 h-3.5" /> Bot
            </a>
          </nav>
        </header>

        <section className="pt-10 sm:pt-14 pb-6">
          <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-stone-500 border border-stone-300 rounded-full px-3 py-1">
            Site search
          </span>
          <h1 className="mt-4 text-[1.9rem] leading-[1.12] sm:text-[2.6rem] sm:leading-[1.08] font-semibold tracking-tight">
            File dhoondo,
            <br />
            <span className="text-stone-400">do ads ke baad unlock.</span>
          </h1>
          <p className="mt-3 text-[15px] text-stone-600 max-w-xl leading-relaxed">
            Bot me jo files index hui hain wahi yahan search hoti hain. Unlock ke baad file seedha
            Telegram bot me milti hai.
          </p>

          <form onSubmit={submit} className="relative mt-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Movie, series ya document ka naam likho…"
              className="w-full rounded-full border border-stone-300 bg-white pl-11 pr-24 sm:pr-28 py-3.5 text-sm placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-stone-900 hover:bg-stone-800 text-stone-50 text-xs font-semibold px-4 py-2.5 transition-colors"
            >
              Search
            </button>
          </form>

          {data.langs && data.langs.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                onClick={() => apply({ q: query, lang: "all" })}
                className={`shrink-0 rounded-full border px-3.5 h-8 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                  lang === "all" ? "bg-stone-900 text-stone-50 border-stone-900" : "border-stone-300 text-stone-600 hover:border-stone-400"
                }`}
              >
                All ({data.all_total})
              </button>
              {data.langs.map((l) => (
                <button
                  key={l.code}
                  onClick={() => apply({ q: query, lang: l.code })}
                  className={`shrink-0 rounded-full border px-3.5 h-8 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                    lang === l.code ? "bg-stone-900 text-stone-50 border-stone-900" : "border-stone-300 text-stone-600 hover:border-stone-400"
                  }`}
                >
                  {l.label} ({l.count})
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="pb-16">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 mb-4 text-sm text-rose-700">
              <Info className="w-4 h-4 mt-0.5 shrink-0" /> {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-2.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[72px] rounded-2xl border border-stone-200 bg-stone-100 animate-pulse" />
              ))}
            </div>
          ) : !query.trim() ? (
            <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center">
              <FolderOpen className="w-8 h-8 text-stone-400 mx-auto mb-3" />
              <p className="text-sm text-stone-600">Upar search box me naam likho.</p>
              <p className="mt-1 text-xs text-stone-400">Example: movie name, series name, PDF ka naam.</p>
            </div>
          ) : data.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 py-16 text-center">
              <p className="text-sm text-stone-700">"{query}" ke liye kuch nahi mila.</p>
              <p className="mt-1 text-xs text-stone-500">Spelling check karo ya chhota naam likho.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-sm text-stone-600">
                  <span className="font-semibold text-stone-900">{data.total}</span> result{data.total === 1 ? "" : "s"}
                  {lang !== "all" && " is language me"}
                </p>
                <p className="text-xs text-stone-400">Page {data.page} / {data.pages}</p>
              </div>

              <div className="space-y-2.5">
                {data.items.map((item) => (
                  <FileCard key={item.id} item={item} busy={busyId === item.id} onUnlock={unlock} />
                ))}
              </div>

              {data.pages > 1 && (
                <div className="mt-5 flex items-center justify-center gap-2">
                  <button
                    onClick={() => apply({ q: query, lang, page: data.page - 1 })}
                    disabled={data.page <= 1}
                    className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3.5 py-2 text-xs font-medium text-stone-700 hover:border-stone-900 disabled:opacity-40 transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Pichla
                  </button>
                  <span className="px-2 text-xs text-stone-500">{data.page} / {data.pages}</span>
                  <button
                    onClick={() => apply({ q: query, lang, page: data.page + 1 })}
                    disabled={data.page >= data.pages}
                    className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3.5 py-2 text-xs font-medium text-stone-700 hover:border-stone-900 disabled:opacity-40 transition-colors"
                  >
                    Agla <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}