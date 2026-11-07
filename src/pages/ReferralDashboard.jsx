import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gift, Copy, Check, Share2, Ticket, Users, Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import SiteFooter from "@/components/SiteFooter";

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

  const link = state?.code ? `${window.location.origin}/stream?ref=${state.code}` : "";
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
        await navigator.share({ title: "TeleFilter", text: "Join and unlock files free", url: link });
        return;
      } catch (e) {}
    }
    copy();
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <header className="flex items-center justify-between py-5 border-b border-stone-200">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-stone-900 text-stone-50">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">TeleFilter</span>
          </Link>
          <Link
            to="/referral-activity"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-stone-900"
          >
            Rewards activity <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        <section className="pb-8 pt-12 sm:pt-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-stone-300 px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-stone-500">
            <Gift className="h-3 w-3" /> Referral dashboard
          </span>
          <h1 className="mt-5 text-[2rem] font-semibold leading-[1.1] tracking-tight sm:text-4xl">
            Invite a friend, earn {amount} free unlock{amount > 1 ? "s" : ""}.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-stone-600">
            Share your link. When your friend completes their first unlock, your credits land here
            automatically.
          </p>
        </section>

        {!state ? (
          <div className="flex justify-center rounded-3xl border border-stone-200 bg-white py-16">
            <Loader2 className="h-5 w-5 animate-spin text-stone-400" />
          </div>
        ) : state.error ? (
          <p className="rounded-3xl border border-dashed border-stone-300 py-12 text-center text-sm text-stone-500">
            Could not load your referral details. Please refresh the page.
          </p>
        ) : state.enabled === false ? (
          <p className="rounded-3xl border border-dashed border-stone-300 py-12 text-center text-sm text-stone-500">
            The referral program is paused right now. Please check back later.
          </p>
        ) : (
          <>
            <section className="rounded-3xl border border-stone-300 bg-white p-5 sm:p-7">
              <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">Your referral link</p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <div className="min-w-0 flex-1 truncate rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-3 text-sm text-stone-700">
                  {link}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={copy}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-4 py-3 text-sm font-semibold text-stone-50 transition-colors hover:bg-stone-800 sm:flex-none"
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    onClick={share}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 px-4 py-3 text-sm font-semibold text-stone-700 transition-colors hover:border-stone-900"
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
                      s.accent ? "border-emerald-300 bg-emerald-50" : "border-stone-200 bg-stone-50"
                    }`}
                  >
                    <p
                      className={`inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] ${
                        s.accent ? "text-emerald-700" : "text-stone-500"
                      }`}
                    >
                      <s.icon className="h-3 w-3" /> {s.label}
                    </p>
                    <p
                      className={`mt-1 text-xl font-semibold tracking-tight ${
                        s.accent ? "text-emerald-800" : "text-stone-900"
                      }`}
                    >
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>

              {state.referred_by_status === "pending" && (
                <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  You joined through a friend's link. Their reward is released after your first unlock.
                </p>
              )}

              <p className="mt-4 text-xs leading-relaxed text-stone-500">
                Use your credits on the unlock page — one credit skips both sponsor stages.
              </p>
            </section>

            <div className="mt-4 flex flex-wrap gap-2 pb-16">
              <Link
                to="/referral-activity"
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2.5 text-xs font-semibold text-stone-50 transition-colors hover:bg-stone-800"
              >
                View rewards activity <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/files"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700 transition-colors hover:border-stone-900"
              >
                Search files
              </Link>
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}