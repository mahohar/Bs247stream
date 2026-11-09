import { Link } from "react-router-dom";
import { Search, Lock, PlayCircle, ArrowRight, Send, Sparkles, ShieldCheck, Timer } from "lucide-react";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

const SECTIONS = [
  {
    id: "search",
    step: "01",
    icon: Search,
    title: "Find your file",
    text: "Search the index by name. Use short keywords, not the full file name.",
    steps: [
      "Open the Files page and type a movie, series or document name in the search box.",
      "Use short keywords such as the title and year — for example “Interstellar 2014”.",
      "Pick the result that matches the quality you want, then copy its unlock link.",
      "Nothing found? Send the same name to the Telegram bot and check its reply.",
    ],
    action: { to: "/files", label: "Search the file index" },
  },
  {
    id: "unlock",
    step: "02",
    icon: Lock,
    title: "Complete the unlock",
    text: "Every unlock has two short sponsor stages. Both timers must finish.",
    steps: [
      "Paste the link on the Home page or open the unlock link the bot sent you.",
      "Stage 1: open the sponsor link in a new tab, come back, and let the timer finish.",
      "Stage 2: repeat the same step to open the second stage.",
      "Have referral credits? Use one free unlock instead and skip both stages.",
    ],
    action: { to: "/", label: "Open the unlock gateway" },
  },
  {
    id: "stream",
    step: "03",
    icon: PlayCircle,
    title: "Watch or download",
    text: "Once the unlock is confirmed, your file opens on the player page.",
    steps: [
      "The player page shows the file name and the available servers.",
      "Choose a server — those with fewer ads are marked with a badge.",
      "Buffering? Switch to another server or lower your connection load.",
      "For documents, use the download button instead of the player.",
    ],
    action: { to: "/stream", label: "Browse streaming titles" },
  },
];

export default function Help() {
  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
        <Seo
          title="bs247 Help — Search, Unlock and Stream"
          description="Step-by-step help for bs247: how to search the file index, finish both unlock stages, use referral credits and play or download your file."
          path="/help"
        />
        <header className="flex items-center justify-between py-4 border-b border-white/[0.07]">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground neon-glow">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="font-heading text-[15px] font-semibold tracking-tight">bs247</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
          >
            Home <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        <section className="pb-10 pt-12 sm:pt-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Help center
          </span>
          <h1 className="mt-5 max-w-2xl text-[1.85rem] font-semibold leading-[1.12] tracking-tight sm:text-5xl sm:leading-[1.05]">
            Three steps from <span className="neon-gradient-text">search to screen</span>.
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            Short instructions for searching the index, finishing the unlock and playing your file without
            errors.
          </p>
        </section>

        <div className="space-y-5 pb-16">
          {SECTIONS.map((s) => (
            <section
              key={s.id}
              id={s.id}
              className="neon-card scroll-mt-6 p-5 sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary/25 to-accent/25 text-primary">
                  <s.icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Step {s.step}</p>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">{s.title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </div>
              </div>

              <ol className="mt-5 space-y-2.5 border-t border-white/[0.07] pt-5">
                {s.steps.map((line, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-relaxed text-foreground/80">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-[11px] font-semibold text-primary">
                      {i + 1}
                    </span>
                    {line}
                  </li>
                ))}
              </ol>

              <Link
                to={s.action.to}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
              >
                {s.action.label} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          ))}
        </div>

        <section className="relative mb-14 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-7 sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-accent/20 blur-3xl" />
          <h2 className="relative text-lg font-semibold tracking-tight sm:text-xl">Still stuck?</h2>
          <p className="relative mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            If a timer does not finish, reload the unlock page once and keep the tab open. Bot not replying?
            Start a fresh chat with it and send the file name again.
          </p>
          <div className="relative mt-5 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Timer className="h-3.5 w-3.5" /> Keep the tab open
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Unlock links are single use
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Send className="h-3.5 w-3.5" /> Bot delivers instantly
            </span>
          </div>
        </section>
      </div>

      <SiteFooter />
    </div>
  );
}