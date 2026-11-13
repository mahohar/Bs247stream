import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Check, Coins, Fingerprint, Loader2, RotateCcw, ArrowRight, ShieldCheck } from "lucide-react";
import { ensureIdentity, getStoredDeviceId, restoreIdentity } from "@/lib/deviceIdentity";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function Account() {
  const [identity, setIdentity] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [restoreInput, setRestoreInput] = useState("");
  const [restoring, setRestoring] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    ensureIdentity()
      .then(setIdentity)
      .catch(() => setError("Could not load your browser ID. Please refresh the page."));
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(identity?.device_id || getStoredDeviceId());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      setError("Copy failed — select the ID and copy it manually.");
    }
  };

  const restore = async () => {
    setRestoring(true);
    setError("");
    setNotice("");
    try {
      const next = await restoreIdentity(restoreInput);
      setIdentity(next);
      setRestoreInput("");
      setNotice("Restored. This browser now uses that ID and its credits.");
    } catch (e) {
      setError("That ID is not valid. Check it and try again.");
    }
    setRestoring(false);
  };

  const id = identity?.device_id || getStoredDeviceId();
  const credits = identity?.credits || 0;

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title="My ID & Credits"
        description="Your Bs247 browser ID and unlock credits. No signup or password — your browser ID is your account."
        path="/account"
      />

      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <section className="pb-6 pt-8 sm:pt-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            <Fingerprint className="h-3 w-3 text-primary" /> No signup needed
          </span>
          <h1 className="mt-4 text-[1.75rem] font-semibold leading-[1.12] tracking-tight sm:text-4xl">
            Your browser is <span className="neon-gradient-text">your account</span>.
          </h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
            There is no email or password. This browser got a unique ID automatically, and your unlock
            credits are saved against it.
          </p>
        </section>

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

        <div className="grid gap-3 pb-10 sm:grid-cols-2">
          <div className="neon-panel p-5 sm:col-span-2">
            <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <Fingerprint className="h-3 w-3" /> Your browser ID
            </p>
            <div className="mt-2 flex items-start gap-2">
              <code className="min-w-0 flex-1 break-all rounded-xl bg-white/[0.04] px-3 py-2.5 text-[12px] leading-relaxed text-foreground/90">
                {id || "…"}
              </code>
              <button
                type="button"
                onClick={copy}
                aria-label="Copy browser ID"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/12 text-muted-foreground transition-colors hover:text-primary"
              >
                {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
              Save this ID. If you clear browser data or switch device, paste it below to get the same
              credits back.
            </p>
          </div>

          <div className="neon-panel p-5">
            <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <Coins className="h-3 w-3" /> Unlock credits
            </p>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-primary">{credits}</p>
            <p className="mt-1 text-xs text-muted-foreground">1 credit = 1 unlock (play or download)</p>
            <Link
              to="/earn"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[11px] font-semibold text-primary-foreground"
            >
              Earn more credits <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="neon-panel p-5">
            <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              <RotateCcw className="h-3 w-3" /> Restore an ID
            </p>
            <input
              value={restoreInput}
              onChange={(e) => setRestoreInput(e.target.value)}
              placeholder="Paste your saved browser ID"
              className="mt-3 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-[12px] text-foreground outline-none focus:border-primary/50"
            />
            <button
              type="button"
              onClick={restore}
              disabled={restoring || !restoreInput.trim()}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-[11px] font-semibold text-foreground/90 disabled:opacity-50"
            >
              {restoring ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
              Use this ID
            </button>
          </div>

          <p className="flex items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] leading-relaxed text-muted-foreground sm:col-span-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            Keep your ID private — anyone who has it can use the credits on it. Credits work only on this
            site and are not tied to Telegram.
          </p>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}