import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ShieldAlert, RefreshCw, Loader2, CheckCircle2 } from "lucide-react";
import { detectAdBlock, confirmAdBlock } from "@/lib/adblock";

// Ye pages ad-dependent nahi hain — yahan blocker check nahi hota
const SKIP = ["/admin", "/analytics", "/ad-settings", "/login", "/register", "/forgot-password", "/reset-password", "/mfa", "/oauth", "/referral-dashboard", "/referral-activity"];
const OK_KEY = "bs247_adblock_ok";

const readOk = () => {
  try { return sessionStorage.getItem(OK_KEY) === "1"; } catch (e) { return false; }
};
const markOk = () => {
  try { sessionStorage.setItem(OK_KEY, "1"); } catch (e) { /* private mode */ }
};

export default function AdBlockGuard() {
  const { pathname } = useLocation();
  const [blocked, setBlocked] = useState(false);
  const [checking, setChecking] = useState(false);
  const skip = SKIP.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (skip || readOk()) return;
    let alive = true;
    confirmAdBlock().then((on) => { if (alive) setBlocked(on); });
    return () => { alive = false; };
  }, [skip]);

  // Blocked hone par har 3 second me apne aap re-check — ad blocker band karte hi page khul jata hai
  useEffect(() => {
    if (!blocked) return;
    let alive = true;
    const id = setInterval(() => {
      detectAdBlock().then((on) => {
        if (!alive || on) return;
        markOk();
        setBlocked(false);
      });
    }, 3000);
    return () => { alive = false; clearInterval(id); };
  }, [blocked]);

  const recheck = async () => {
    setChecking(true);
    const on = await detectAdBlock();
    if (!on) markOk();
    setBlocked(on);
    setChecking(false);
  };

  if (skip || !blocked) return null;

  return (
    <div className="fixed inset-0 z-[120] grid place-items-center overflow-y-auto bg-background/95 px-4 py-8 backdrop-blur-md">
      <div className="neon-panel w-full max-w-md p-6 text-center">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-amber-400/30 bg-amber-400/10 text-amber-300">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-semibold tracking-tight sm:text-xl">Turn off your ad blocker to use bs247</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          bs247 is free because of ads. With an ad blocker on, ads and unlock steps cannot load, so the site
          stays locked for you.
        </p>

        <div className="mt-4 space-y-2 text-left">
          {[
            "Open your browser's extensions and pause / disable the ad blocker.",
            "On Brave, tap the lion icon and turn Shields down for this site.",
            "Using uBlock, AdGuard or a DNS blocker? Whitelist bs247 and reload.",
          ].map((line) => (
            <div key={line} className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <p className="text-[12px] leading-relaxed text-foreground/80">{line}</p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={recheck}
          disabled={checking}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent py-3.5 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.01]"
        >
          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {checking ? "Checking…" : "I turned it off — check again"}
        </button>
        <p className="mt-2 text-[11px] text-muted-foreground">This page unlocks on its own once ads can load.</p>

        <button
          type="button"
          onClick={() => { markOk(); setBlocked(false); }}
          className="mt-3 text-[11px] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
        >
          I don't use an ad blocker — continue
        </button>
      </div>
    </div>
  );
}