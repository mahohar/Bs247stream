import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import PostCard from "@/components/home/PostCard";
import BannerSlot from "@/components/home/BannerSlot";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function Blog() {
  const [posts, setPosts] = useState([]);
  const [banner, setBanner] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [postPage, bannerPage] = await Promise.all([
          base44.entities.BlogPost.filter({ published: true }, { sort: "-created_date", limit: 30 }),
          base44.entities.AdBanner.filter({ enabled: true, placement: "home_top" }, { limit: 5 }),
        ]);
        setPosts(postPage.items || []);
        setBanner((bannerPage.items || [])[0] || null);
      } catch (e) {}
      setLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title="Bs247 Blog — Guides, Updates & Unlock Tips"
        description="Bs247 blog: guides on unlocking files, new movie and series releases, and updates about the Bs247 Telegram bot."
        path="/blog"
      />
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-7 sm:py-10">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-4 mb-8">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary">
            <ArrowLeft className="w-4 h-4" /> Home
          </Link>
          <span className="text-sm font-semibold tracking-tight">Bs247 Blog</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">All <span className="neon-gradient-text">posts</span></h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Guides, updates and unlock tips.</p>

        <div className="mt-6 mb-8"><BannerSlot banner={banner} /></div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : posts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-14 text-center text-sm text-muted-foreground">
            No posts published yet.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {posts.map((post, i) => <PostCard key={post.id} post={post} featured={i === 0} />)}
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}