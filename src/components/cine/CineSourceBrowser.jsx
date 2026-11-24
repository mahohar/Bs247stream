import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import LastPlayback from '@/components/video/LastPlayback';
import CineSearchBar from "@/components/cine/CineSearchBar";
import CineCatalog from "@/components/cine/CineCatalog";
import CineHomeRows from "@/components/cine/CineHomeRows";
import CineSearchResults from "@/components/cine/CineSearchResults";
import CinePlayerPanel from "@/components/cine/CinePlayerPanel";
import CineApiPanel from "@/components/cine/CineApiPanel";

export default function CineSourceBrowser() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const category = params.get("category") || "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const path = params.get("title") || "";
  const link = params.get("link") || "";
  const name = params.get("name") || "";
  const [text, setText] = useState(query);
  useEffect(() => setText(query), [query]);
  const change = values => {
    const next = new URLSearchParams(params);
    next.delete("type"); next.delete("id"); next.delete("pass");
    Object.entries(values).forEach(([key, value]) => value ? next.set(key, String(value)) : next.delete(key));
    setParams(next);
  };
  const select = item => {
    if (item.path) change({ title: item.path, link: "", name: "" });
    else if (item.url) change({ link: item.url, name: item.title, title: "" });
    window.scrollTo({ top: 0 });
  };
  const browsing = !path && !link && !query && category !== "all";
  return (
    <>
      {!path && !link && <LastPlayback section="cine" />}
      <CineSearchBar value={text} onChange={setText} busy={false} onSubmit={event => { event.preventDefault(); change({ q: text.trim().slice(0, 100), title: "", link: "", name: "", page: "" }); }} onClear={() => { setText(""); change({ q: "", title: "", link: "", name: "", page: "" }); }} />
      {!path && !link && (
        <label className="mt-4 block text-xs text-muted-foreground">Browse original catalog
          <select value={category} onChange={event => change({ category: event.target.value, q: "", page: "" })} className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-base text-foreground sm:w-auto">
            <option value="all">All titles</option><option value="movies">Movies</option><option value="series">Series</option><option value="anime">Animation / anime</option><option value="hindi">Hindi</option><option value="english">English</option><option value="dual">Dual audio</option>
          </select>
        </label>
      )}
      {link
        ? <div className="mt-4"><CineApiPanel key={link} url={link} name={name} onClose={() => change({ link: "", name: "" })} /></div>
        : path
          ? <div className="mt-4"><CinePlayerPanel key={path} path={path} onClose={() => change({ title: "" })} /></div>
          : query
            ? <CineSearchResults query={query} onSelect={select} />
            : browsing
              ? <CineCatalog query="" category={category} page={page} onPage={value => change({ page: value })} onSelect={select} />
              : <CineHomeRows onSelect={select} />}
    </>
  );
}