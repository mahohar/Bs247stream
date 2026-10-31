import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Send, MousePointerClick, Lock, ArrowRight, Sparkles, Timer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ShortenBar from "@/components/home/ShortenBar";
import BannerSlot from "@/components/home/BannerSlot";
import PostCard from "@/components/home/PostCard";
import SiteFooter from "@/components/SiteFooter";

const STAGES = [
  {
    icon: MousePointerClick,
    step: "Stage 1",
    title: "Open the first ad",
    text: "The sponsor link opens in a new tab. Come back and let the timer finish — the next stage opens right away.",
  },
  {
    icon: Timer,
    step: "Stage 2",
    title: "Open the second ad",
    text: "Same process here — open the ad, and the Unlock button becomes active once the timer ends.",
  },
  {
    icon: Lock,
    step: "Final",
    title: "Get your file or movie",
    text: "After both stages the bot sends the file, or the movie player opens.",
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
        <header className="flex flex-wrap items-center justify-between gap-4 py-5 border-b border-stone-200">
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
            <Link to="/terabox" className="px-3 py-2 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              TeraBox
            </Link>
            <a href="#blog" className="hidden sm:inline-flex px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition-colors">
              Blog
            </a>
            <a href="#how" className="hidden sm:inline-flex px-3 py-2 rounded-full text-stone-600 hover:text-stone-900 hover:bg-stone-200/70 transition-colors">
              How it works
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
              Paste a link.
              <br />
              <span className="text-stone-400">Unlock the file after two ads.</span>
            </h1>
            <p className="mt-4 text-[15px] sm:text-base text-stone-600 max-w-xl leading-relaxed">
              Search on the Telegram bot and paste the link it gives you here — complete two short
              sponsor steps and your file or movie unlocks instantly.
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
              <p className="text-sm text-stone-500 mt-1">Guides, updates and unlock tips.</p>
            </div>
            {posts.length > 0 && (
              <Link to="/blog" className="text-sm font-medium text-stone-900 hover:underline underline-offset-2">
                View all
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
              No posts published yet — add one from the admin panel.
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
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1">The unlock has two stages</h2>
          <p className="text-sm text-stone-600 mb-6">One sponsor link and one timer per stage.</p>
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
            Note: finishing the timer is not proof of an ad click — the timer only opens the next step.
          </p>
        </section>

        {/* Bot CTA */}
        <section id="bot" className="pb-14 sm:pb-16 scroll-mt-6">
          <div className="bg-stone-900 text-stone-100 rounded-3xl p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center gap-6 justify-between">
            <div className="max-w-md">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">Search for files on the bot</h2>
              <p className="mt-2 text-sm text-stone-400 leading-relaxed">
                Movie, series or document — type the name and get the unlock link instantly. Movies unlock
                only through the bot's /imdb and search flow.
              </p>
            </div>
            <a
              href={botHref}
              target={botUsername ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-stone-50 text-stone-900 font-semibold rounded-full px-6 py-3 hover:bg-white transition-colors shrink-0"
            >
              Open Telegram bot <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </section>

      </div>

      <SiteFooter />
    </div>
  );
}