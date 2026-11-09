import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import AdBlockPopup from "@/components/adblock/AdBlockPopup";
import { confirmAdBlock } from "@/lib/adblock";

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

  // Blocked hone par apne aap re-check (timer + tab wapas focus) —
  // blocker band karte hi popup khud hat jata hai
  useEffect(() => {
    if (!blocked) return;
    let alive = true;
    let busy = false;

    const check = () => {
      if (busy) return;
      busy = true;
      confirmAdBlock()
        .then((on) => {
          busy = false;
          if (!alive || on) return;
          markOk();
          setBlocked(false);
        })
        .catch(() => { busy = false; });
    };

    const id = setInterval(check, 4000);
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      clearInterval(id);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [blocked]);

  const recheck = async () => {
    setChecking(true);
    const on = await confirmAdBlock();
    if (!on) markOk();
    setBlocked(on);
    setChecking(false);
  };

  if (skip || !blocked) return null;

  return (
    <AdBlockPopup
      checking={checking}
      onRecheck={recheck}
      onReload={() => window.location.reload()}
      onContinue={() => { markOk(); setBlocked(false); }}
    />
  );
}