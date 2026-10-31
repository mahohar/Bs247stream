import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2, Clock, Calendar, XCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { base44 } from "@/api/base44Client";
import BannerSlot from "@/components/home/BannerSlot";
import { Image } from "@/components/ui/image";
import SiteFooter from "@/components/SiteFooter";

export default function BlogPost() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const page = await base44.entities.BlogPost.filter({ slug }, { limit: 1 });
        setPost((page.items || [])[0] || null);
        const b = await base44.entities.AdBanner.filter(
          { enabled: true, placement: { $in: ["post_top", "post_bottom"] } },
          { limit: 10 }
        );
        setBanners(b.items || []);
      } catch (e) {}
      setLoading(false);
    })();
  }, [slug]);

  const top = banners.find((b) => b.placement === "post_top");
  const bottom = banners.find((b) => b.placement === "post_bottom");

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-stone-900" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center px-6">
        <div className="text-center">
          <XCircle className="w-9 h-9 text-stone-400 mx-auto mb-3" />
          <p className="text-sm text-stone-700">This post was not found.</p>
          <Link to="/blog" className="mt-4 inline-block text-sm font-medium text-stone-900 underline underline-offset-2">
            View all posts
          </Link>
        </div>
      </div>
    );
  }

  const created = post.created_date ? new Date(post.created_date) : null;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-7 sm:py-10">
        <Link to="/blog" className="inline-flex items-center gap-1.5 text-sm text-stone-600 hover:text-stone-900">
          <ArrowLeft className="w-4 h-4" /> Blog
        </Link>

        <header className="mt-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.14em] text-stone-500">
            {post.tag && <span>{post.tag}</span>}
            {post.read_minutes ? (
              <span className="inline-flex items-center gap-1 normal-case tracking-normal">
                <Clock className="w-3 h-3" /> {post.read_minutes} min read
              </span>
            ) : null}
            {created && (
              <span className="inline-flex items-center gap-1 normal-case tracking-normal">
                <Calendar className="w-3 h-3" /> {created.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            )}
          </div>
          <h1 className="mt-3 text-[1.75rem] leading-tight sm:text-4xl font-semibold tracking-tight">{post.title}</h1>
          {post.excerpt && <p className="mt-3 text-[15px] leading-relaxed text-stone-600">{post.excerpt}</p>}
        </header>

        {top && <div className="mt-6"><BannerSlot banner={top} /></div>}

        {post.cover_image && (
          <div className="mt-6 overflow-hidden rounded-2xl border border-stone-300 bg-stone-100">
            <Image src={post.cover_image} alt={post.title} className="w-full h-auto" />
          </div>
        )}

        <article className="prose prose-stone max-w-none mt-7 prose-headings:font-semibold prose-headings:tracking-tight prose-p:text-stone-700 prose-p:leading-relaxed prose-a:text-stone-900">
          <ReactMarkdown>{post.content || ""}</ReactMarkdown>
        </article>

        {bottom && <div className="mt-8"><BannerSlot banner={bottom} /></div>}

        <div className="mt-10 rounded-2xl border border-stone-300 bg-white p-5">
          <h2 className="text-sm font-semibold">Need to unlock a file?</h2>
          <p className="mt-1 text-sm text-stone-600">
            Get the link from the bot, then paste it on the home page and complete the two sponsor steps.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-semibold text-stone-50 hover:bg-stone-800 transition-colors"
          >
            Open the unlock page
          </Link>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}