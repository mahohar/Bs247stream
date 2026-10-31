import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Loader2, RefreshCw, Database, Search, Wrench, AlertTriangle, CheckCircle2, Link2, Copy } from "lucide-react";
import AdminDedupe from "@/components/admin/AdminDedupe";

export default function AdminIndexTools() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);
  const [query, setQuery] = useState("");
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState(null);
  const [links, setLinks] = useState(null);
  const [linkBusy, setLinkBusy] = useState("");
  const [copied, setCopied] = useState("");

  const makeLinks = async (fileId) => {
    setLinkBusy(fileId);
    setLinks(null);
    try {
      const res = await base44.functions.invoke("streamLink", { action: "create", file_index_id: fileId });
      if (res.data && !res.data.error) setLinks(res.data);
      else setLinks({ error: res.data.error || "Link nahi bana." });
    } catch (e) {
      setLinks({ error: "Link nahi bana — dobara try karo." });
    }
    setLinkBusy("");
  };

  const copyLink = async (value, key) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(""), 2000);
    } catch (e) {}
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await base44.functions.invoke("indexTools", { action: "overview" });
      setOverview(res.data && !res.data.error ? res.data : null);
    } catch (e) {
      setOverview(null);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const run = async (action, payload = {}) => {
    setBusy(action);
    setMessage(null);
    try {
      const res = await base44.functions.invoke("indexTools", { action, ...payload });
      if (res.data.error) {
        setMessage({ ok: false, text: res.data.error });
      } else if (action === "clean_duplicates") {
        setMessage({ ok: true, text: `${res.data.removed} duplicate records hata diye.` });
        load();
      } else if (action === "fix_keywords") {
        setMessage({ ok: true, text: `${res.data.updated} files ke keywords dobara ban gaye.` });
        load();
      }
      return res.data;
    } catch (e) {
      setMessage({ ok: false, text: e?.response?.data?.error || "Kuch galat ho gaya." });
    } finally {
      setBusy("");
    }
  };

  const runTest = async () => {
    if (!query.trim()) return;
    setTesting(true);
    setTest(null);
    try {
      const res = await base44.functions.invoke("indexTools", { action: "search_test", query: query.trim() });
      setTest(res.data);
    } catch (e) {
      setTest({ error: e?.response?.data?.error || "Search fail hua." });
    }
    setTesting(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold flex items-center gap-2"><Database className="w-4 h-4 text-sky-400" /> Index Health</h2>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 border border-slate-800 rounded-full px-3 py-1.5 hover:text-white hover:border-slate-600"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {loading && !overview ? (
        <div className="flex justify-center py-16"><Loader2 className="w-7 h-7 animate-spin text-sky-400" /></div>
      ) : !overview ? (
        <p className="text-sm text-slate-500">Index data load nahi hua — dobara try karo.</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Indexed files", value: overview.total },
              { label: "Channels", value: (overview.channels || []).length },
              { label: "Missing keywords", value: overview.missing_keywords },
            ].map((c) => (
              <div key={c.label} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
                <div className="text-xl sm:text-2xl font-bold tracking-tight">{Number(c.value || 0).toLocaleString("en-IN")}</div>
                <div className="text-[11px] text-slate-500 mt-1">{c.label}</div>
              </div>
            ))}
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
            <h3 className="text-sm font-semibold flex items-center gap-2"><Wrench className="w-3.5 h-3.5 text-sky-400" /> Index repair</h3>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => run("fix_keywords")}
                disabled={!!busy || !overview.missing_keywords}
                className="inline-flex items-center gap-1.5 text-xs border border-slate-700 rounded-lg px-3 py-2 text-slate-300 hover:border-slate-500 disabled:opacity-40"
              >
                {busy === "fix_keywords" ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
                Keywords repair ({overview.missing_keywords})
              </button>
            </div>
            {message && (
              <p className={`text-xs flex items-center gap-1.5 ${message.ok ? "text-emerald-400" : "text-rose-400"}`}>
                {message.ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />} {message.text}
              </p>
            )}
            <p className="text-[11px] text-slate-600">
              {Number(overview.scanned || 0).toLocaleString("en-IN")} records scan hue ({overview.total > overview.scanned ? "pehle " + overview.scanned.toLocaleString("en-IN") + " tak" : "poora index"}).
            </p>
          </div>

          <AdminDedupe />

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
            <h3 className="text-sm font-semibold flex items-center gap-2"><Search className="w-3.5 h-3.5 text-sky-400" /> Search test</h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") runTest(); }}
                placeholder="jaise: pathan 2023"
                className="flex-1 bg-slate-950/70 border border-slate-800 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-sky-500/60"
              />
              <button
                onClick={runTest}
                disabled={testing || !query.trim()}
                className="inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-sky-500 to-indigo-500 text-white text-sm font-medium rounded-xl px-4 py-2.5 disabled:opacity-50"
              >
                {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />} Test
              </button>
            </div>

            {test && test.error && <p className="text-xs text-rose-400">{test.error}</p>}
            {test && !test.error && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">{(test.results || []).length} results · {test.took_ms} ms</p>
                {(test.results || []).length === 0 && (
                  <p className="text-sm text-slate-500">Koi match nahi — file index me nahi hai ya naam alag hai.</p>
                )}
                {(test.results || []).map((r) => (
                  <div key={r.id} className="bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2.5 flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-slate-200 truncate">{r.file_name}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        score {r.score} · {r.matched} tokens · msg {r.message_id}
                      </div>
                    </div>
                    <button
                      onClick={() => makeLinks(r.id)}
                      disabled={!!linkBusy}
                      className="shrink-0 inline-flex items-center gap-1.5 text-[11px] border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-300 hover:border-slate-500 disabled:opacity-40"
                    >
                      {linkBusy === r.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Link2 className="w-3 h-3" />} Link
                    </button>
                  </div>
                ))}
              </div>
            )}

            {links && (
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-2">
                {links.error ? (
                  <p className="text-xs text-rose-400">{links.error}</p>
                ) : (
                  <>
                    <p className="text-xs text-slate-300 truncate">{links.file_name}</p>
                    {[
                      { key: "watch", label: "Watch page", value: links.watch_url },
                      { key: "stream", label: "Stream link", value: links.stream_url },
                      { key: "download", label: "Download link", value: links.download_url },
                    ].map((row) => (
                      <div key={row.key} className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-500 w-24 shrink-0">{row.label}</span>
                        <code className="flex-1 truncate text-[11px] text-sky-300">{row.value}</code>
                        <button
                          onClick={() => copyLink(row.value, row.key)}
                          className="shrink-0 text-[10px] border border-slate-700 rounded-md px-2 py-1 text-slate-400 hover:text-white"
                        >
                          <Copy className="w-3 h-3" /> {copied === row.key ? "Copied" : ""}
                        </button>
                      </div>
                    ))}
                    {!links.bridge_ready && (
                      <p className="text-[11px] text-amber-400">Bridge configured nahi hai — link ban gaya, par play/download tabhi chalega jab Bridge set ho.</p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-6">
            <h3 className="text-sm font-semibold mb-4">Channel wise files</h3>
            {(overview.channels || []).length === 0 ? (
              <p className="text-sm text-slate-500">Abhi koi indexed channel nahi.</p>
            ) : (
              <div className="space-y-2">
                {(overview.channels || []).map((c) => (
                  <div key={c.chat_id} className="flex items-center justify-between text-sm bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-2.5">
                    <span className="truncate text-slate-300">
                      {c.title || c.chat_id}
                      {!c.known && <span className="text-[10px] text-amber-400 ml-2">bot se linked nahi</span>}
                    </span>
                    <span className="text-sky-400 font-medium shrink-0 ml-3">{Number(c.count || 0).toLocaleString("en-IN")}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}