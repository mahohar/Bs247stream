import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { ArrowLeft, Film, Loader2, Search } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";
import TeraBoxDataCard from "@/components/terabox/TeraBoxDataCard";
import { Input } from "@/components/ui/input";

const PAGE_SIZE = 60;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default function TeraBoxData() {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [total, setTotal] = useState(null);

  useEffect(() => {
    const id = setTimeout(() => setTerm(query.trim()), 350);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const filter = term ? { search_key: { $regex: escapeRegex(term.toLowerCase()) } } : {};
    base44.entities.TeraBoxItem.filter(filter, { sort: "-created_date", limit: PAGE_SIZE })
      .then((page) => {
        if (!alive) return;
        setItems(page.items || []);
        setCursor(page.next_cursor || null);
        setHasMore(!!page.has_more);
      })
      .catch(() => {
        if (alive) setItems([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [term]);

  useEffect(() => {
    base44.entities.TeraBoxItem.count()
      .then(setTotal)
      .catch(() => {});
  }, []);

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const filter = term ? { search_key: { $regex: escapeRegex(term.toLowerCase()) } } : {};
      const page = await base44.entities.TeraBoxItem.filter(filter, {
        sort: "-created_date",
        limit: PAGE_SIZE,
        cursor,
      });
      setItems((prev) => [...prev, ...(page.items || [])]);
      setCursor(page.next_cursor || null);
      setHasMore(!!page.has_more);
    } catch {
      setHasMore(false);
    }
    setLoadingMore(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background font-body text-foreground">
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-5">
          <Link to="/terabox" className="inline-flex items-center gap-2 text-sm font-semibold">
            <ArrowLeft className="h-4 w-4" /> TeraBox
          </Link>
          <nav className="flex items-center gap-4 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-foreground">Home</Link>
            <span aria-current="page" className="font-medium text-foreground">3.5</span>
          </nav>
        </header>

        <section className="pt-8 sm:pt-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            <Film className="h-3.5 w-3.5" /> TeraBox Library
          </span>
          <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">TeraBox Data</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {total != null ? `${total.toLocaleString("en-IN")} titles available` : "All imported titles, ready to play."}
          </p>

          <div className="relative mt-5 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title…"
              className="pl-9"
            />
          </div>
        </section>

        <section className="py-7">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border py-16 text-center">
              <p className="text-sm text-muted-foreground">
                {term ? "No title matched this search." : "No data yet. Import your link list (CSV / TXT) from the admin panel."}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {items.map((item) => (
                  <TeraBoxDataCard key={item.id} item={item} />
                ))}
              </div>

              {hasMore && (
                <div className="mt-6 flex justify-center">
                  <button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
                  >
                    {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                    {loadingMore ? "Loading…" : "Load more"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}