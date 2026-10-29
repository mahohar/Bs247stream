import { Link } from "react-router-dom";
import { Send, Search, LockOpen, ShieldCheck, Zap, Database, BarChart3, Settings2, ArrowRight, Bot, Film } from "lucide-react";

const SAMPLE_STATS = [
  { label: "Indexed Files", value: "10,00,000+", icon: Database },
  { label: "Searches Today", value: "12,480", icon: Search },
  { label: "Unlocks Today", value: "3,215", icon: LockOpen },
  { label: "Active Users", value: "8,940", icon: ShieldCheck },
];

const STEPS = [
  {
    icon: Search,
    title: "1. Search karo",
    text: "Bot ko file ka naam likho — 10 lakh+ files wale index me se instant match milta hai.",
  },
  {
    icon: LockOpen,
    title: "2. Unlock page kholo",
    text: "Bot ek locked link bhejta hai. Page par ad links click karo aur countdown complete karo.",
  },
  {
    icon: Send,
    title: "3. File lo",
    text: "Unlock hote hi 'Get File' button dabao — bot aapko file turant bhej dega.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* glow background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[32rem] h-[32rem] bg-sky-500/20 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-[28rem] h-[28rem] bg-indigo-600/20 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6">
        {/* Nav */}
        <nav className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between sm:py-6">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center shadow-lg shadow-sky-500/30">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold tracking-tight">AutoFilter Bot</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/stream"
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 whitespace-nowrap text-xs sm:text-sm text-sky-300 hover:text-white border border-sky-500/40 hover:border-sky-400 bg-sky-500/10 rounded-full px-3 sm:px-4 py-2 transition-colors"
            >
              <Film className="w-4 h-4" /> Movies &amp; Shows
            </Link>
            <Link
              to="/admin"
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 whitespace-nowrap text-xs sm:text-sm text-slate-300 hover:text-white border border-slate-700 hover:border-slate-500 rounded-full px-3 sm:px-4 py-2 transition-colors"
            >
              <Settings2 className="w-4 h-4" /> Admin Panel
            </Link>
          </div>
        </nav>

        {/* Hero */}
        <header className="pt-10 pb-12 sm:pt-16 sm:pb-14 text-center">
          <div className="inline-flex items-center gap-2 text-xs text-sky-300 border border-sky-500/30 bg-sky-500/10 rounded-full px-4 py-1.5 mb-5 sm:mb-7">
            <Zap className="w-3.5 h-3.5" /> Auto-Filter + Adsterra Monetization
          </div>
          <h1 className="text-[2rem] leading-[1.1] sm:text-5xl md:text-6xl font-bold tracking-tight md:leading-[1.05]">
            Telegram files,
            <br />
            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-400 bg-clip-text text-transparent">
              seconds me unlocked
            </span>
          </h1>
          <p className="mt-5 sm:mt-6 text-slate-400 max-w-xl mx-auto text-sm sm:text-base md:text-lg leading-relaxed px-1">
            Bot me file search karo, unlock page par ads se unlock karo, aur file turant pao.
            Poori channel history auto-indexed — koi manual kaam nahi.
          </p>
          <div className="mt-9 flex items-center justify-center gap-4 flex-wrap">
            <a
              href="#how"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 text-white font-medium rounded-full px-7 py-3 shadow-lg shadow-sky-500/25 transition-all"
            >
              Kaise kaam karta hai <ArrowRight className="w-4 h-4" />
            </a>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 border border-slate-700 hover:border-sky-500/60 text-slate-200 hover:text-white rounded-full px-7 py-3 transition-colors"
            >
              Bot setup karo
            </Link>
          </div>
        </header>

        {/* Sample stats (placeholder data — admin panel live stats dikhata hai) */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 pb-12 sm:pb-16">
          {SAMPLE_STATS.map((s) => (
            <div
              key={s.label}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 backdrop-blur"
            >
              <s.icon className="w-5 h-5 text-sky-400 mb-2 sm:mb-3" />
              <div className="text-lg sm:text-2xl font-bold tracking-tight">{s.value}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label} · sample</div>
            </div>
          ))}
        </section>

        {/* How it works */}
        <section id="how" className="pb-14 sm:pb-24">
          <h2 className="text-center text-2xl sm:text-3xl font-bold tracking-tight mb-8 sm:mb-12">Kaise kaam karta hai</h2>
          <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
            {STEPS.map((step) => (
              <div
                key={step.title}
                className="group bg-slate-900/70 border border-slate-800 hover:border-sky-500/40 rounded-2xl p-5 sm:p-7 backdrop-blur transition-colors"
              >
                <div className="w-11 h-11 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center mb-4 sm:mb-5 group-hover:bg-sky-500/20 transition-colors">
                  <step.icon className="w-5 h-5 text-sky-400" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Owner strip */}
        <section className="pb-14 sm:pb-24">
          <div className="bg-gradient-to-br from-slate-900 to-slate-900/40 border border-slate-800 rounded-3xl p-6 sm:p-10 text-center">
            <BarChart3 className="w-7 h-7 sm:w-8 sm:h-8 text-sky-400 mx-auto mb-3 sm:mb-4" />
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mb-3">Owner? Sab kuch ek panel me</h2>
            <p className="text-slate-400 max-w-lg mx-auto text-xs sm:text-sm leading-relaxed mb-6 sm:mb-7">
              Bot token &amp; webhook setup, unlock timer, Adsterra ad links, join-check, auto-delete,
              broadcast aur live earning stats — sirf Admin Panel se control karo.
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 bg-white text-slate-900 font-semibold rounded-full px-7 py-3 hover:bg-slate-200 transition-colors"
            >
              Admin Panel kholo <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        <footer className="border-t border-slate-800 py-8 text-center text-xs text-slate-600">
          AutoFilter Bot · Auto-index + Unlock monetization system
        </footer>
      </div>
    </div>
  );
}