import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Send, MousePointerClick, Lock, ArrowRight, Sparkles, Timer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ShortenBar from "@/components/home/ShortenBar";
import BannerSlot from "@/components/home/BannerSlot";
import PostCard from "@/components/home/PostCard";

const STAGES = [
  {
    icon: MousePointerClick,
    step: "Stage 1",
    title: "Pehla ad kholo",
    text: "Sponsor link naye tab me khulta hai. Wapas aakar timer complete karo — agla stage turant khul jaata hai.",
  },
  {
    icon: Timer,
    step: "Stage 2",
    title: "Dusra ad kholo",
    text: "Yahan bhi same process — ad kholo, timer khatam hone par Unlock button active ho jata hai.",
  },
  {
    icon: Lock,
    step: "Final",
    title: "File / movie milegi",
    text: "Dono stages ke baad bot file bhej deta hai, ya movie player khul jaata hai.",
  },
];

export default function Home() {
  const [posts, setPosts] = useState([]);
  const [banners, setBanners] = useState({});
  const [botUsername, setBotUsername] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [postPage, bannerPage, info] = await Promise.all([
          base44.entities.BlogPost.filter({ published: true }, { sort: "-created_date", limit: 6 }),
          base44.entities.AdBanner.filter({ enabled: true, placement: { $in: ["home_top", "home_inline"] } }, { limit: 10 }),
          base44.functions.invoke("siteInfo", {}).catch(() => null),
        ]);
        setPosts(postPage.items || []);
        const map = {};
        (bannerPage.items || []).forEach((b) => { if (!map[b.placement]) map[b.placement] = b; });
        setBanners(map);
        if (info?.data?.bot_username) setBotUsername(info.data.bot_username);
      } catch (e) {}
      setLoading(false);
    })();
  }, []);

  const list = posts;
  const botHref = botUsername ? `https://t.me/${botUsername}` : "#bot";

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Nav */}
        <header className="flex items-center justify-between gap-4 py-5 border-b border-stone-200">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-stone-900 text-stone-50 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="font-semibold tracking-tight text-[15px]">TeleFilter</span>
          </Link>
          <nav className="flex items-center gap-1.5 sm:gap-2 text-sm">
            <Link to="/files" className="px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition-colors">
              Files
            </Link>
            <a href="#blog" className="hidden sm:inline-flex px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition-colors">
              Blog
            </a>
            <a href="#how" className="hidden sm:inline-flex px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition-colors">
              Kaise kaam karta hai
            </a>
            <a
              href={botHref}
              target={botUsername ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 bg-stone-900 hover:bg-stone-800 text-stone-50 rounded-full px-4 py-2 font-medium transition-colors"
            >
              <Send className="w-3.5 h-3.5" /> Bot
            </a>
          </nav>
        </header>

        {/* Hero + shortener */}
        <section className="pt-12 sm:pt-16 pb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-stone-500 border border-stone-300 rounded-full px-3 py-1">
              Link unlock gateway
            </span>
            <h1 className="mt-5 text-[2.1rem] leading-[1.08] sm:text-5xl sm:leading-[1.05] font-semibold tracking-tight">
              Ek link paste karo.
              <br />
              <span className="text-stone-400">Do ads ke baad file unlock.</span>
            </h1>
            <p className="mt-4 text-[15px] sm:text-base text-stone-600 max-w-xl leading-relaxed">
              Telegram bot se search karo, bot jo link bhejta hai wo yahan paste karo — do chhote
              sponsor steps complete karne par file ya movie turant milti hai.
            </p>
          </div>

          <div className="mt-7 max-w-2xl">
            <ShortenBar botUsername={botUsername} />
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> Server-verified unlock token</span>
            <span className="inline-flex items-center gap-1.5"><Timer className="w-3.5 h-3.5" /> 2-stage timer</span>
            <span className="inline-flex items-center gap-1.5"><Send className="w-3.5 h-3.5" /> Instant bot delivery</span>
          </div>
        </section>

        {/* Top banner */}
        <section className="pb-12">
          <BannerSlot banner={banners.home_top} />
        </section>

        {/* Blog */}
        <section id="blog" className="pb-14 sm:pb-16 scroll-mt-6">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">Latest posts</h2>
              <p className="text-sm text-stone-500 mt-1">Guides, updates aur unlock tips.</p>
            </div>
            {posts.length > 0 && (
              <Link to="/blog" className="text-sm font-medium text-stone-900 hover:underline underline-offset-2">
                Sab dekho
              </Link>
            )}
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 gap-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-56 rounded-2xl border border-stone-200 bg-stone-100 animate-pulse" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-stone-300 py-12 text-center text-sm text-stone-500">
              Abhi koi post publish nahi hui — admin panel se add karo.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {list.map((post, i) => (
                <PostCard key={post.slug || post.id} post={post} featured={i === 0} />
              ))}
            </div>
          )}

          {banners.home_inline && <div className="mt-4"><BannerSlot banner={banners.home_inline} /></div>}
        </section>

        {/* Stage explainer */}
        <section id="how" className="pb-14 sm:pb-16 scroll-mt-6">
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1">Unlock do stage me hota hai</h2>
          <p className="text-sm text-stone-600 mb-6">Har stage par ek sponsor link aur ek timer.</p>
          <div className="grid sm:grid-cols-3 gap-4">
            {STAGES.map((s) => (
              <div key={s.step} className="bg-white border border-stone-300 rounded-2xl p-5">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-stone-500">
                  <div className="w-8 h-8 rounded-lg bg-stone-900 text-stone-50 flex items-center justify-center">
                    <s.icon className="w-4 h-4" />
                  </div>
                  {s.step}
                </div>
                <h3 className="mt-3.5 font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600">{s.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-stone-500">
            Note: timer complete hona ad click ki guarantee nahi — timer sirf agla step kholta hai.
          </p>
        </section>

        {/* Bot CTA */}
        <section id="bot" className="pb-14 sm:pb-16 scroll-mt-6">
          <div className="bg-stone-900 text-stone-100 rounded-3xl p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center gap-6 justify-between">
            <div className="max-w-md">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">Bot par file search karo</h2>
              <p className="mt-2 text-sm text-stone-400 leading-relaxed">
                Movie, series ya document — naam likho aur unlock link turant pao. Movies sirf bot ke
                /imdb aur search flow se unlock hoti hain.
              </p>
            </div>
            <a
              href={botHref}
              target={botUsername ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-stone-50 text-stone-900 font-semibold rounded-full px-6 py-3 hover:bg-white transition-colors shrink-0"
            >
              Telegram bot kholo <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>

        <footer className="border-t border-stone-200 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>TeleFilter · Unlock gateway + blog</span>
          <div className="flex items-center gap-4">
            <Link to="/blog" className="hover:text-stone-900 transition-colors">Blog</Link>
            <Link to="/admin" className="hover:text-stone-900 transition-colors">Admin</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}