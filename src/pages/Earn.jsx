import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Coins, Loader2, ShieldCheck, Ticket, ArrowRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import OfferCard from "@/components/earn/OfferCard";
import EarnHistory from "@/components/earn/EarnHistory";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function Earn() {
  const [state, setState] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [starting, setStarting] = useState("");

  const load = () =>
    base44.functions
      .invoke("earn", { action: "list" })
      .then((res) => setState(res.data || {}))
      .catch(() => setError("Could not load the offers. Please refresh the page."));

  useEffect(() => {
    load();
  }, []);

  const start = async (offer, opts = {}) => {
    setStarting(offer.id);
    setError("");
    setNotice("");
    let out = null;
    // In-app viewer me link site ke andar khulta hai, isliye tab nahi kholte.
    // Baaki jagah click ke turant baad blank tab kholte hain — warna browser ka
    // popup blocker async response ke baad window.open ko block kar deta hai.
    const tab = opts.inApp ? null : window.open("about:blank", "_blank");
    try {
      const res = await base44.functions.invoke("earn", { action: "start", offer_id: offer.id });
      const d = res.data || {};
      if (d.url) {
        if (tab) {
          tab.opener = null;
          tab.location.href = d.url;
        } else if (!opts.inApp) {
          window.open(d.url, "_blank", "noopener,noreferrer");
        }
        out = d;
      } else {
        tab?.close();
        if (d.error === "cooldown") {
          const mins = Math.max(1, Math.ceil((d.wait || 0) / 60));
          setError(`This offer is already claimed. Try another offer, or come back in ${mins}m.`);
        } else if (d.error === "rate_limited") {
          setError("Too many offer starts today. Please try again tomorrow.");
        } else if (d.error === "login_required") {
          setError("Please log in to earn credits.");
        } else {
          setError("This offer is not available right now.");
        }
      }
    } catch (e) {
      tab?.close();
      setError("Could not open the offer. Please try again.");
    }
    setStarting("");
    return out;
  };

  // Offer ke andar click confirm — server attempt par record karta hai.
  const confirmClick = async (offer, attemptId) => {
    try {
      await base44.functions.invoke("earn", { action: "click", attempt_id: attemptId });
    } catch (e) {
      // click record fail ho to claim par dobara batayenge
    }
  };

  const claim = async (offer, attemptId) => {
    setError("");
    setNotice("");
    try {
      const res = await base44.functions.invoke("earn", { action: "claim", attempt_id: attemptId });
      const d = res.data || {};
      if (d.ok) {
        const lockedMins = Math.max(1, Math.round((Number(d.cooldown_seconds) || 3600) / 60));
        setNotice(`+${d.credits} credit added. Balance: ${d.balance}. This offer is now locked for ${lockedMins}m.`);
        load();
        return d;
      }
      if (d.error === "click_required") {
        setError("Click record nahi hua. Offer ke andar “Click karke offer kholen” dabaiye, phir claim karein.");
      } else if (d.error === "too_early") {
        setError(
          `This click was not counted yet. Stay on the offer page for at least ${offer.seconds || 30} seconds, tap inside it once, then claim again.`
        );
      } else if (d.error === "already_claimed") {
        setNotice("This click was already claimed.");
        load();
        return { ok: true };
      } else if (d.error === "cooldown") {
        const mins = Math.max(1, Math.ceil((d.wait || 0) / 60));
        setError(`This offer was already claimed. Try another offer — this one opens again in ${mins}m.`);
        load();
        return d;
      } else if (d.error === "expired") {
        setError("This click expired. Open the offer again to earn.");
      } else {
        setError("Could not verify this click. Please open the offer again.");
      }
    } catch (e) {
      setError("Could not verify this click. Please open the offer again.");
    }
    return null;
  };

  const offers = state?.offers || [];

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title="Earn Free Unlocks"
        description="Complete a short sponsor offer on Bs247 and earn a credit — one credit unlocks any file, playback or download instantly."
        path="/earn"
      />

      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6">
        <section className="pb-6 pt-8 sm:pt-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <Coins className="h-3 w-3 text-primary" /> Earn credits
          </span>
          <h1 className="mt-4 text-[1.75rem] font-semibold leading-[1.12] tracking-tight sm:text-4xl">
            One offer, <span className="neon-gradient-text">one free unlock</span>.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            Pick an offer, follow the short steps written on the card, and a credit lands in your balance.
            Every offer pays once per hour, so rotate between them for more credits.
          </p>
        </section>

        {!state && !error && (
          <div className="flex justify-center rounded-3xl border border-white/[0.07] bg-white/[0.03] py-16">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}

        {error && (
          <p className="mb-4 rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </p>
        )}

        {notice && (
          <p className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-2.5 text-xs text-emerald-200">
            {notice}
          </p>
        )}

        {state && (
          <div className="space-y-4 pb-14">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="neon-panel p-5">
                <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  <Ticket className="h-3 w-3" /> Your credits
                </p>
                <p className="mt-1 text-3xl font-semibold tracking-tight text-primary">{state.balance || 0}</p>
                <p className="mt-1 text-xs text-muted-foreground">1 credit = 1 unlock (play or download)</p>
              </div>
              <div className="neon-panel p-5">
                <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  <ShieldCheck className="h-3 w-3" /> How it is confirmed
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Open the offer, click once on the ad inside that page and let it run in the background, then
                  claim. The check runs on our server, so instant claims, refreshes or a page you never touched
                  do not count. Each offer pays once per lock period.
                </p>
              </div>
            </div>

            {state.logged_in === false && (
              <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3.5">
                <p className="text-sm font-semibold text-amber-200">Log in to earn credits</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-200/80">
                  Credits are tied to your account so they can be spent on any unlock.
                </p>
                <Link
                  to="/login"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-2 text-[11px] font-semibold text-amber-950"
                >
                  Log in <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}

            <section>
              <h2 className="mb-2 text-sm font-semibold tracking-tight">Available offers</h2>
              {offers.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-xs text-muted-foreground">
                  No offers are live right now. Please check back soon.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {offers.map((offer) => (
                    <OfferCard
                      key={offer.id}
                      offer={offer}
                      busy={starting === offer.id}
                      onStart={start}
                      onClaim={claim}
                      onConfirmClick={confirmClick}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-2 text-sm font-semibold tracking-tight">Your activity</h2>
              <EarnHistory history={state.history} />
            </section>

            <div className="flex flex-wrap gap-2">
              <Link
                to="/referral-dashboard"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
              >
                Referral rewards <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/files"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
              >
                Unlock a file <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}