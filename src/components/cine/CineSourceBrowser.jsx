import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import CineSearchBar from "@/components/cine/CineSearchBar";
import CineCatalog from "@/components/cine/CineCatalog";
import CinePlayerPanel from "@/components/cine/CinePlayerPanel";

export default function CineSourceBrowser() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const category = params.get("category") || "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const path = params.get("title") || "";
  const [text, setText] = useState(query);
  useEffect(() => setText(query), [query]);
  const change = values => {
    const next = new URLSearchParams(params);
    next.delete("type"); next.delete("id"); next.delete("pass");
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, String(value)) : next.delete(key));
    setParams(next);
  };
  return (
    <>
      <CineSearchBar value={text} onChange={setText} busy={false} onSubmit={event => { event.preventDefault(); change({ q: text.trim().slice(0, 100), title: "", page: "" }); }} onClear={() => { setText(""); change({ q: "", title: "", page: "" }); }} />
      {!path && <label className="mt-4 block text-xs text-muted-foreground">Browse original catalog
        <select value={category} onChange={event => change({ category: event.target.value, q: "", page: "" })} className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-base text-foreground sm:w-auto">
          <option value="all">All titles</option><option value="movies">Movies</option><option value="series">Series</option><option value="anime">Animation / anime</option><option value="hindi">Hindi</option><option value="english">English</option><option value="dual">Dual audio</option>
        </select>
      </label>}
      {path ? <div className="mt-4"><CinePlayerPanel key={path} path={path} onClose={() => change({ title: "" })} /></div> : <CineCatalog query={query} category={category} page={page} onPage={value => change({ page: value })} onSelect={value => { change({ title: value }); window.scrollTo({ top: 0 }); }} />}
    </>
  );
}