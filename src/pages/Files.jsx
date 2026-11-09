import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import ShareButton from "@/components/ShareButton";
import { Search, Loader2, Send, ChevronLeft, ChevronRight, Info, FolderOpen } from "lucide-react";
import FileCard from "@/components/files/FileCard";
import DownloadMatches from "@/components/files/DownloadMatches";
import PullToRefresh from "@/components/PullToRefresh";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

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
  const [disabled, setDisabled] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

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
        if (d.error) setError("Search failed. Please try again in a moment.");
        else if (d.disabled) { setDisabled(true); setData(EMPTY); }
        else {
          setDisabled(false);
          setData({
            items: d.items || [],
            total: d.total || 0,
            all_total: d.all_total || 0,
            page: d.page || 1,
            pages: d.pages || 1,
            langs: d.langs || [],
          });
        }
      })
      .catch(() => { if (!cancelled) setError("Search failed. Please try again in a moment."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [query, pageNo, lang, refreshKey]);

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

  const refresh = () => setRefreshKey((k) => k + 1);

  const unlock = async (item) => {
    setBusyId(item.id);
    try {
      const res = await base44.functions.invoke("fileUnlock", { file_index_id: item.id });
      const d = res.data || {};
      if (d.token) navigate(`/unlock?token=${d.token}`);
      else setError(d.error === "not_configured" ? "Bot setup is incomplete — please ask the admin." : "Could not create the unlock link. Please try again.");
    } catch (e) {
      setError("Could not create the unlock link. Please try again.");
    }
    setBusyId("");
  };

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title="bs247 File Search — Find and Unlock Files"
        description="Search the bs247 file index for movies, series, documents and more, then unlock the download link in two quick steps."
        path="/files"
      />
      <PullToRefresh onRefresh={refresh}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-4 border-b border-white/[0.07]">
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">File index</span>
          <nav className="flex items-center gap-1.5 text-sm sm:gap-2">
            <ShareButton path="/files" title="Search files on bs247" />
            <a
              href={botUsername ? `https://t.me/${botUsername}` : "/"}
              target={botUsername ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2 font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
            >
              <Send className="w-3.5 h-3.5" /> Bot
            </a>
          </nav>
        </header>

        <section className="pt-10 sm:pt-14 pb-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Site search
          </span>
          <h1 className="mt-4 text-[1.9rem] font-semibold leading-[1.12] tracking-tight sm:text-[2.6rem] sm:leading-[1.08]">
            Find a file on bs247,
            <br />
            <span className="neon-gradient-text">unlock it after two ads.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            Only the files indexed in the bot can be searched here. After unlocking, the file arrives
            directly in the Telegram bot — and videos also play right here, loading in small 4 MB chunks
            instead of downloading the whole file first.
          </p>

          <form onSubmit={submit} className="relative mt-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type a movie, series or document name…"
              className="w-full rounded-full border border-white/10 bg-white/[0.04] py-3.5 pl-11 pr-24 text-sm text-foreground placeholder:text-muted-foreground/70 transition-colors focus:border-primary/50 focus:shadow-neon focus:outline-none sm:pr-28"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
            >
              Search
            </button>
          </form>

          {data.langs && data.langs.length > 1 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                onClick={() => apply({ q: query, lang: "all" })}
                className={`shrink-0 select-none rounded-full border px-3.5 h-8 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                  lang === "all" ? "bg-primary/20 text-primary border-primary/50" : "border-white/10 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                }`}
              >
                All ({data.all_total})
              </button>
              {data.langs.map((l) => (
                <button
                  key={l.code}
                  onClick={() => apply({ q: query, lang: l.code })}
                  className={`shrink-0 select-none rounded-full border px-3.5 h-8 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                    lang === l.code ? "bg-primary/20 text-primary border-primary/50" : "border-white/10 text-muted-foreground hover:border-primary/40 hover:text-foreground"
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
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              <Info className="w-4 h-4 mt-0.5 shrink-0" /> {error}
            </div>
          )}

          <DownloadMatches query={query} />

          {loading ? (
            <div className="space-y-2.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[72px] animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]" />
              ))}
            </div>
          ) : disabled ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-16 text-center">
              <p className="text-sm text-foreground/80">File search is turned off right now.</p>
              <p className="mt-1 text-xs text-muted-foreground">Use the Telegram bot to find files, or check back later.</p>
            </div>
          ) : !query.trim() ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-16 text-center">
              <FolderOpen className="mx-auto mb-3 h-8 w-8 text-primary/70" />
              <p className="text-sm text-foreground/80">Type a name in the search box above.</p>
              <p className="mt-1 text-xs text-muted-foreground">Example: movie name, series name, PDF name.</p>
            </div>
          ) : data.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-16 text-center">
              <p className="text-sm text-foreground/80">No results for "{query}".</p>
              <p className="mt-1 text-xs text-muted-foreground">Check the spelling or try a shorter name.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 mb-3">
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-primary">{data.total}</span> result{data.total === 1 ? "" : "s"}
                  {lang !== "all" && " in this language"}
                </p>
                <p className="text-xs text-muted-foreground">Page {data.page} / {data.pages}</p>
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
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Previous
                  </button>
                  <span className="px-2 text-xs text-muted-foreground">{data.page} / {data.pages}</span>
                  <button
                    onClick={() => apply({ q: query, lang, page: data.page + 1 })}
                    disabled={data.page >= data.pages}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-40"
                  >
                    Next <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
        </div>

        <SiteFooter />
      </PullToRefresh>
    </div>
  );
}