import { Link } from "react-router-dom";
import { Sparkles, FolderOpen, Film, ShieldCheck } from "lucide-react";

const YEAR = new Date().getFullYear();

export default function SiteFooter({ variant = "light" }) {
  const dark = variant === "dark";

  const shell = dark
    ? "border-slate-800 bg-slate-950 text-slate-400"
    : "border-stone-200 bg-stone-50 text-stone-600";
  const strong = dark ? "text-slate-100" : "text-stone-900";
  const muted = dark ? "text-slate-500" : "text-stone-500";
  const card = dark ? "border-slate-800 bg-slate-900/50" : "border-stone-300 bg-white";
  const pill = dark
    ? "border-slate-700 text-slate-200 hover:border-sky-500/60 hover:text-white"
    : "border-stone-300 text-stone-800 hover:border-stone-900";

  return (
    <footer className={`border-t ${shell}`}>
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className={`inline-flex items-center gap-2 text-sm font-semibold ${strong}`}>
              <Sparkles className="w-4 h-4" /> TeleFilter
            </p>
            <p className={`mt-1.5 text-xs ${muted}`}>
              One bot, two front-ends. Open whichever you prefer.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/files"
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${pill}`}
            >
              <FolderOpen className="w-3.5 h-3.5" /> Version 2.0
            </Link>
            <Link
              to="/stream"
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold transition-colors ${pill}`}
            >
              <Film className="w-3.5 h-3.5" /> Version 3.0
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <div className={`rounded-2xl border p-4 ${card}`}>
            <h2 className={`text-[11px] font-bold uppercase tracking-[0.16em] ${strong}`}>Copyright</h2>
            <p className="mt-2 text-[11px] leading-relaxed">
              © {YEAR} TeleFilter. All rights reserved. The TeleFilter name, logo, layout and site code belong
              to their respective owner and may not be copied or reused without permission. Movie and series
              titles, posters, ratings and descriptions belong to their original copyright holders and are
              shown here for identification purposes only.
            </p>
          </div>

          <div className={`rounded-2xl border p-4 ${card}`}>
            <h2 className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] ${strong}`}>
              <ShieldCheck className="w-3.5 h-3.5" /> Disclaimer
            </h2>
            <p className="mt-2 text-[11px] leading-relaxed">
              We do not host, upload, store or transmit any files on this website. This site only shows an
              index of file names and public movie information; every file stays on the third-party platform
              that owns it (such as Telegram) and is delivered by that platform. We do not encourage or
              support piracy, and we are not affiliated with Telegram, TMDB or any streaming provider. If you
              are a rights holder and want a listing removed, message the bot admin and it will be deleted.
            </p>
          </div>
        </div>

        <div className={`mt-7 flex flex-col gap-3 border-t pt-5 text-xs sm:flex-row sm:items-center sm:justify-between ${dark ? "border-slate-800" : "border-stone-200"}`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link to="/" className={`font-medium transition-colors ${dark ? "hover:text-white" : "hover:text-stone-900"}`}>
              Home
            </Link>
            <Link to="/files" className={`font-medium transition-colors ${dark ? "hover:text-white" : "hover:text-stone-900"}`}>
              Files
            </Link>
            <Link to="/stream" className={`font-medium transition-colors ${dark ? "hover:text-white" : "hover:text-stone-900"}`}>
              Stream
            </Link>
            <Link to="/terabox" className="font-medium transition-colors hover:underline">
              TeraBox
            </Link>
            <Link to="/terabox-data" className="text-[10px] tracking-wide hover:underline">
              3.5
            </Link>
            <Link to="/blog" className={`font-medium transition-colors ${dark ? "hover:text-white" : "hover:text-stone-900"}`}>
              Blog
            </Link>
            <Link to="/admin" className={`font-medium transition-colors ${dark ? "hover:text-white" : "hover:text-stone-900"}`}>
              Admin
            </Link>
          </div>
          <p className={muted}>TeleFilter · Unlock gateway + file index</p>
        </div>
      </div>
    </footer>
  );
}