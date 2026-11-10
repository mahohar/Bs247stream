import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gift, Copy, Check, Share2, Ticket, Users, ArrowRight, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { maskedShareUrl, plainShareUrl } from "@/lib/shareLink";
import AppDownloadCard from "@/components/referral/AppDownloadCard";
import JoinCodeCard from "@/components/referral/JoinCodeCard";
import SiteFooter from "@/components/SiteFooter";
import DeleteAccountCard from "@/components/account/DeleteAccountCard";

export default function ReferralDashboard() {
  const [state, setState] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke("referral", { action: "me" })
      .then((res) => alive && setState(res.data || {}))
      .catch(() => alive && setState({ error: true }));
    return () => {
      alive = false;
    };
  }, []);

  const [masked, setMasked] = useState("");

  useEffect(() => {
    if (!state?.code) return;
    let alive = true;
    maskedShareUrl(`/stream?ref=${state.code}`).then((u) => alive && setMasked(u));
    return () => {
      alive = false;
    };
  }, [state?.code]);

  const refresh = () => {
    base44.functions
      .invoke("referral", { action: "me" })
      .then((res) => setState(res.data || {}))
      .catch(() => {});
  };

  const link = state?.code ? masked || plainShareUrl(`/stream?ref=${state.code}`) : "";
  const amount = state?.reward_amount || 1;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {}
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "bs247", text: "Join and unlock files free", url: link });
        return;
      } catch (e) {}
    }
    copy();
  };

  return (
    <div className="min-h-screen text-foreground">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <header className="flex items-center justify-between py-4 border-b border-white/[0.07]">
          <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Referrals</span>
          <Link
            to="/referral-activity"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
          >
            Rewards activity <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        <section className="pb-8 pt-12 sm:pt-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <Gift className="h-3 w-3 text-primary" /> Referral dashboard
          </span>
          <h1 className="mt-5 text-[2rem] font-semibold leading-[1.1] tracking-tight sm:text-4xl">
            Invite a friend, earn <span className="neon-gradient-text">{amount} free unlock{amount > 1 ? "s" : ""}</span>.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            Share your link. When your friend completes their first unlock, your credits land here
            automatically.
          </p>
        </section>

        {!state ? (
          <div className="flex justify-center rounded-3xl border border-white/[0.07] bg-white/[0.03] py-16">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : state.error ? (
          <p className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center text-sm text-muted-foreground">
            Could not load your referral details. Please refresh the page.
          </p>
        ) : state.enabled === false ? (
          <p className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] py-12 text-center text-sm text-muted-foreground">
            The referral program is paused right now. Please check back later.
          </p>
        ) : (
          <>
            <section className="neon-panel p-5 sm:p-7">
              <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">Your referral link</p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <div className="min-w-0 flex-1 truncate rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-sm text-foreground/80">
                  {link}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={copy}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-primary to-accent px-4 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.02] sm:flex-none"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    onClick={share}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
                  >
                    <Share2 className="h-4 w-4" /> Share
                  </button>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: "Invited", value: state.invited || 0, icon: Users },
                  { label: "Completed", value: state.completed || 0, icon: Check },
                  { label: "Credits", value: state.balance || 0, icon: Ticket, accent: true },
                  { label: "Total earned", value: state.total_earned || 0, icon: Gift },
                ].map((s) => (
                  <div
                    key={s.label}
                    className={`rounded-2xl border px-3.5 py-3 ${
                      s.accent ? "border-primary/40 bg-primary/10" : "border-white/[0.07] bg-white/[0.03]"
                    }`}
                  >
                    <p
                      className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] ${
                        s.accent ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      <s.icon className="h-3 w-3" /> {s.label}
                    </p>
                    <p
                      className={`mt-1 text-xl font-semibold tracking-tight ${
                        s.accent ? "text-primary" : "text-foreground"
                      }`}
                    >
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>

              {state.referred_by_status === "pending" && (
                <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
                  You joined through a friend's link. Their reward is released after your first unlock.
                </p>
              )}

              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Use your credits on the unlock page — one credit skips both sponsor stages.
              </p>
            </section>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <AppDownloadCard appUrl={state.app_url} code={state.code} />
              <JoinCodeCard
                status={state.referred_by_status}
                enabled={state.enabled !== false}
                onJoined={refresh}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2 pb-16">
              <Link
                to="/referral-activity"
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-transform hover:scale-[1.03]"
              >
                View rewards activity <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/files"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
              >
                Search files
              </Link>
            </div>
          </>
        )}

        <div className="pb-16">
          <DeleteAccountCard />
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}