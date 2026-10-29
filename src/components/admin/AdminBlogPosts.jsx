import { useEffect, useState } from "react";
import { Trash2, Loader2, Save, FileText, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";

const inputCls =
  "w-full bg-slate-950/60 border border-slate-800 focus:border-sky-500/60 rounded-lg px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 outline-none transition-colors";

const slugify = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);

const EMPTY = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image: "",
  tag: "",
  read_minutes: 3,
  published: true,
};

export default function AdminBlogPosts() {
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const page = await base44.entities.BlogPost.filter({}, { sort: "-created_date", limit: 50 });
      setPosts(page.items || []);
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    const payload = {
      ...form,
      slug: slugify(form.slug || form.title),
      read_minutes: Number(form.read_minutes) || 3,
    };
    try {
      if (form.id) await base44.entities.BlogPost.update(form.id, payload);
      else await base44.entities.BlogPost.create(payload);
      setForm(EMPTY);
      await load();
    } catch (e) {}
    setSaving(false);
  };

  const remove = async (id) => {
    try {
      await base44.entities.BlogPost.delete(id);
      setPosts((p) => p.filter((x) => x.id !== id));
      if (form.id === id) setForm(EMPTY);
    } catch (e) {}
  };

  const togglePublish = async (post) => {
    try {
      await base44.entities.BlogPost.update(post.id, { published: post.published === false });
      setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, published: p.published === false } : p)));
    } catch (e) {}
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-sky-400" />
            <h2 className="font-semibold">{form.id ? "Post edit karo" : "Naya post"}</h2>
          </div>
          {form.id && <button onClick={() => setForm(EMPTY)} className="text-xs text-slate-400 hover:text-slate-200">Naya</button>}
        </div>

        <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" className={inputCls} />
        <div className="grid sm:grid-cols-3 gap-2.5">
          <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="slug (khali chhodo = auto)" className={inputCls} />
          <input value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} placeholder="Tag (Guide)" className={inputCls} />
          <input type="number" min={1} max={60} value={form.read_minutes} onChange={(e) => setForm({ ...form, read_minutes: e.target.value })} placeholder="Read minutes" className={inputCls} />
        </div>
        <input value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} placeholder="Cover image URL" className={inputCls} />
        <textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="Short excerpt (list me dikhta hai)" rows={2} className={inputCls} />
        <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Content — Markdown chalta hai" rows={8} className={inputCls} />

        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={form.published !== false}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="accent-sky-500"
            />
            Publish
          </label>
          <button
            onClick={save}
            disabled={saving || !form.title.trim()}
            className="inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-white text-sm font-semibold rounded-xl px-4 py-2.5 transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save post
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-sky-400" /></div>
      ) : posts.length === 0 ? (
        <p className="text-xs text-slate-500 text-center py-6 border border-dashed border-slate-800 rounded-2xl">
          Abhi koi post nahi — upar se likho.
        </p>
      ) : (
        <div className="space-y-2">
          {posts.map((p) => (
            <div key={p.id} className="flex items-center gap-3 bg-slate-900/70 border border-slate-800 rounded-xl p-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{p.title}</div>
                <div className="text-[11px] text-slate-500 truncate">/{p.slug}</div>
              </div>
              <button
                onClick={() => togglePublish(p)}
                className={`shrink-0 text-[11px] rounded-full px-2.5 py-1 border transition-colors ${
                  p.published !== false
                    ? "border-emerald-500/40 text-emerald-300 bg-emerald-500/10"
                    : "border-slate-700 text-slate-500"
                }`}
              >
                {p.published !== false ? "Live" : "Draft"}
              </button>
              <button onClick={() => setForm({ ...EMPTY, ...p })} className="shrink-0 text-xs text-slate-400 hover:text-slate-200 px-1">Edit</button>
              <button onClick={() => remove(p.id)} className="shrink-0 p-2 text-slate-500 hover:text-rose-400 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={() => setForm(EMPTY)}
        className="inline-flex items-center gap-1.5 text-xs text-sky-300 border border-sky-500/30 rounded-lg px-3 py-2 hover:bg-sky-500/10 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" /> Naya post
      </button>
    </div>
  );
}