import { motion } from "framer-motion";
import { ShieldAlert, RefreshCw, Loader2, RotateCw, CheckCircle2 } from "lucide-react";

const STEPS = [
  "Open your browser's extensions and pause / disable the ad blocker.",
  "On Brave, tap the lion icon and turn Shields down for this site.",
  "Using uBlock, AdGuard or a DNS blocker? Whitelist this site, then reload.",
];

// White + red ad blocker popup — site ke apne fonts/radius ke saath
export default function AdBlockPopup({ checking, onRecheck, onContinue, onReload }) {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-950/70 px-4 py-8 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="w-full max-w-sm overflow-hidden rounded-2xl bg-white text-slate-900 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)]"
      >
        <div className="bg-gradient-to-r from-red-600 to-red-500 px-5 py-5 text-white">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 ring-1 ring-white/30">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <h2 className="mt-3 font-heading text-lg font-bold leading-tight tracking-tight">
            Ad blocker detected
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-white/85">
            This site stays free because of ads. Please turn your blocker off to continue.
          </p>
        </div>

        <div className="space-y-3 px-5 py-4">
          {STEPS.map((line, i) => (
            <div key={line} className="flex items-start gap-2.5">
              <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full bg-red-50 text-[11px] font-bold text-red-600 ring-1 ring-red-100">
                {i + 1}
              </span>
              <p className="text-[12px] leading-relaxed text-slate-600">{line}</p>
            </div>
          ))}
        </div>

        <div className="space-y-2 px-5 pb-5">
          <button
            type="button"
            onClick={onRecheck}
            disabled={checking}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-70"
          >
            {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {checking ? "Checking…" : "I turned it off — check again"}
          </button>
          <button
            type="button"
            onClick={onReload}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-white py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
          >
            <RotateCw className="h-4 w-4" /> Reload page
          </button>

          <p className="flex items-start gap-1.5 pt-1 text-[11px] leading-relaxed text-slate-500">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            This page unlocks by itself the moment ads are able to load again.
          </p>

          <button
            type="button"
            onClick={onContinue}
            className="w-full pt-1 text-center text-[11px] font-medium text-slate-400 underline underline-offset-4 transition-colors hover:text-slate-600"
          >
            I don't use an ad blocker — continue
          </button>
        </div>
      </motion.div>
    </div>
  );
}