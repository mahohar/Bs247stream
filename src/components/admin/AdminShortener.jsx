import { useState } from "react";
import { Link2, Image as ImageIcon, FileText, Lock, Gift } from "lucide-react";
import AdminUnlockStages from "@/components/admin/AdminUnlockStages";
import AdminBanners from "@/components/admin/AdminBanners";
import AdminBlogPosts from "@/components/admin/AdminBlogPosts";
import AdminReferrals from "@/components/admin/AdminReferrals";

const SUB_TABS = [
  { id: "stages", label: "Unlock stages", icon: Lock },
  { id: "referrals", label: "Referrals", icon: Gift },
  { id: "banners", label: "Banner ads", icon: ImageIcon },
  { id: "posts", label: "Blog posts", icon: FileText },
];

export default function AdminShortener() {
  const [sub, setSub] = useState("stages");

  return (
    <div className="space-y-4">
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-sky-400" />
          <h2 className="font-semibold">Shortener home</h2>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          The home page is a link-shortener gateway — control unlock stages, banner ads and blog posts from here.
          Movies are not listed on the home page; they unlock only from the bot&apos;s /imdb and search.
        </p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {SUB_TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs rounded-full px-3.5 py-2 border transition-colors ${
              sub === t.id
                ? "bg-sky-500/15 border-sky-500/50 text-sky-300"
                : "border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600"
            }`}
          >
            <t.icon className="w-3.5 h-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {sub === "stages" && <AdminUnlockStages />}
      {sub === "referrals" && <AdminReferrals />}
      {sub === "banners" && <AdminBanners />}
      {sub === "posts" && <AdminBlogPosts />}
    </div>
  );
}