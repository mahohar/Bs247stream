import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Send, MousePointerClick, Lock, ArrowRight, Sparkles, Timer, ShieldCheck, Film, FolderOpen, Zap } from "lucide-react";
import { base44 } from "@/api/base44Client";
import ShortenBar from "@/components/home/ShortenBar";
import BannerSlot from "@/components/home/BannerSlot";
import PostCard from "@/components/home/PostCard";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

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

const NAV = [
  { to: "/plex", label: "Plex" },
  { to: "/plex/otts", label: "OTT" },
  { to: "/files", label: "Files" },
  { to: "/stream", label: "Stream" },
  { to: "/terabox", label: "TeraBox" },
  { to: "/blog", label: "Blog" },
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
    <div className="min-h-screen text-foreground">
      <Seo
        title="bs247 — Watch Movies, Series & Anime Online"
        description="bs247 is the fastest place to stream and download movies, web series and anime in HD. Search the bs247 Telegram bot, unlock a link and play instantly."
        path="/"
      />
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {/* Nav */}
        <header className="sticky top-0 z-40 -mx-4 border-b border-white/[0.06] bg-background/70 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
          <div className="flex items-center gap-2 py-3 sm:gap-4 sm:py-3.5">
            <Link to="/" className="group flex shrink-0 items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground neon-glow">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="font-heading text-[15px] font-semibold tracking-tight">bs247</span>
            </Link>

            <nav className="-mr-1 flex min-w-0 flex-1 items-center justify-end gap-0.5 overflow-x-auto text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-1">
              {NAV.map((n) => (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`shrink-0 rounded-full px-2.5 py-2 transition-colors hover:bg-white/[0.06] hover:text-foreground sm:px-3 ${
                    n.label === "Blog" ? "hidden sm:inline-flex text-muted-foreground" : "text-muted-foreground"
                  }`}
                >
                  {n.label}
                </Link>
              ))}
              <a href="#how" className="hidden rounded-full px-3 py-2 text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground sm:inline-flex">
                How it works
              </a>
              <a
                href={botHref}
                target={botUsername ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-3.5 py-2 font-semibold text-primary-foreground transition-transform hover:scale-[1.03] sm:px-4"
              >
                <Send className="h-3.5 w-3.5" /> Bot
              </a>
            </nav>
          </div>
        </header>

        {/* Hero */}
        <section className="grid items-center gap-10 pb-12 pt-12 sm:pt-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              Link unlock gateway
            </span>

            <h1 className="mt-5 text-[1.75rem] font-semibold leading-[1.14] tracking-tight sm:text-5xl sm:leading-[1.06] lg:text-6xl">
              bs247 — paste a link.
              <br />
              <span className="neon-gradient-text">Unlock after two ads.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-base">
              bs247 is a movie, series and file unlock gateway. Search on the bs247 Telegram bot and paste the
              link it gives you here — complete two short sponsor steps and your file or movie unlocks instantly.
            </p>

            <div className="mt-7 max-w-2xl">
              <ShortenBar botUsername={botUsername} />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-primary" /> Server-verified token</span>
              <span className="inline-flex items-center gap-1.5"><Timer className="h-3.5 w-3.5 text-primary" /> 2-stage timer</span>
              <span className="inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-primary" /> Instant bot delivery</span>
            </div>
          </div>

          {/* Flow preview */}
          <div className="neon-card relative overflow-hidden p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-accent/20 blur-3xl" />
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">The unlock flow</p>
            <div className="mt-4 space-y-2.5">
              {[
                { icon: FolderOpen, label: "Bot gives you a link", tag: "step 0" },
                { icon: MousePointerClick, label: "Two sponsor visits", tag: "stage 1" },
                { icon: Timer, label: "Timers run quietly", tag: "stage 2" },
                { icon: Film, label: "File or player opens", tag: "done" },
              ].map((row, i) => (
                <div
                  key={row.label}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-3"
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${i === 3 ? "bg-primary/15 text-primary" : "bg-white/[0.05] text-muted-foreground"}`}>
                    <row.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">{row.label}</span>
                  <span className="shrink-0 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{row.tag}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-primary to-accent" />
            </div>
          </div>
        </section>

        {/* Top banner */}
        <section className="pb-12">
          <BannerSlot banner={banners.home_top} />
        </section>

        {/* Blog */}
        <section id="blog" className="scroll-mt-24 pb-14 sm:pb-16">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Latest posts</h2>
              <p className="mt-1 text-sm text-muted-foreground">Guides, updates and unlock tips.</p>
            </div>
            {posts.length > 0 && (
              <Link to="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline underline-offset-4">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-56 animate-pulse rounded-2xl border border-white/[0.06] bg-white/[0.03]" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-sm text-muted-foreground">
              No posts published yet — add one from the admin panel.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {list.map((post, i) => (
                <PostCard key={post.slug || post.id} post={post} featured={i === 0} />
              ))}
            </div>
          )}

          {banners.home_inline && <div className="mt-4"><BannerSlot banner={banners.home_inline} /></div>}
        </section>

        {/* Stage explainer */}
        <section id="how" className="scroll-mt-24 pb-14 sm:pb-16">
          <h2 className="mb-1 text-xl font-semibold tracking-tight sm:text-2xl">The unlock has two stages</h2>
          <p className="mb-6 text-sm text-muted-foreground">One sponsor link and one timer per stage.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {STAGES.map((s) => (
              <div key={s.step} className="neon-card p-5">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                    <s.icon className="h-4 w-4" />
                  </span>
                  {s.step}
                </div>
                <h3 className="mt-3.5 font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Note: finishing the timer is not proof of an ad click — the timer only opens the next step.
          </p>
        </section>

        {/* About / SEO content */}
        <section className="pb-14 sm:pb-16">
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">What is bs247?</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            bs247 is a free movie, series and file unlock platform. Every unlock link comes from the bs247
            Telegram bot: you search a title, open two short sponsor stages, and the file arrives in the bot
            while movies and series play straight in the built-in player.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              { icon: Film, title: "Movies & series", text: "Trending, top rated and new releases with details, player and download links." },
              { icon: FolderOpen, title: "File index", text: "Search the bs247 index for movies, series and documents by name." },
              { icon: Zap, title: "Two-step unlock", text: "Two sponsor stages and a timer, then your link is ready instantly." },
            ].map((c) => (
              <div key={c.title} className="neon-card p-4">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
                  <c.icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-sm font-semibold tracking-tight">{c.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Bot CTA */}
        <section id="bot" className="scroll-mt-24 pb-14 sm:pb-16">
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] via-white/[0.02] to-transparent p-7 sm:p-10">
            <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />
            <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="max-w-md">
                <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Search for files on the bot</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Movie, series or document — type the name and get the unlock link instantly. Movies unlock
                  only through the bot's /imdb and search flow.
                </p>
              </div>
              <a
                href={botHref}
                target={botUsername ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-accent px-6 py-3 font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
              >
                Open Telegram bot <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  );
}