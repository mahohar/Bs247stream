import { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Lock, Loader2, ShieldCheck, Ticket } from "lucide-react";
import StageCard from "@/components/unlock/StageCard";
import CreditUnlock from "@/components/unlock/CreditUnlock";
import { startPlexUnlock } from "@/lib/plexClient";

// Guest browser ke liye ek local id — unlock isi device par yaad rehta hai
function guestId() {
  try {
    const existing = localStorage.getItem("plex_guest");
    if (existing) return existing;
    const fresh = `g${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem("plex_guest", fresh);
    return fresh;
  } catch (e) {
    return "guest";
  }
}

// Plex content ke liye wahi 2-stage ad unlock + referral credit system
export default function PlexUnlockGate({ target, label, onUnlocked }) {
  const [token, setToken] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [started, setStarted] = useState({ 1: false, 2: false });
  const [remaining, setRemaining] = useState({ 1: 15, 2: 15 });
  const [clicks, setClicks] = useState({ 1: [], 2: [] });
  const [phase, setPhase] = useState({ 1: "idle", 2: "idle" });
  const [completing, setCompleting] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [stageError, setStageError] = useState("");
  const retryRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const start = await startPlexUnlock(target, label, guestId());
        if (cancelled) return;
        setToken(start.token);
        if (start.already) {
          onUnlocked(start.token);
          return;
        }
        const res = await base44.functions.invoke("unlockCheck", { token: start.token });
        const d = res.data || {};
        if (cancelled) return;
        if (d.error) {
          setError("Unlock check failed. Please try again.");
        } else if (d.unlocked) {
          onUnlocked(start.token);
        } else {
          setData(d);
          setStarted({ 1: !!d.stage1_started, 2: !!d.stage2_started });
          setRemaining({
            1: d.stage1_visible_remaining != null ? d.stage1_visible_remaining : d.stage1_visible || 15,
            2: d.stage2_visible_remaining != null ? d.stage2_visible_remaining : d.stage2_visible || 15,
          });
          setClicks({ 1: d.stage1_clicks || [], 2: d.stage2_clicks || [] });
          setPhase({ 1: d.stage1_confirm ? "retry" : "idle", 2: d.stage2_confirm ? "retry" : "idle" });
        }
      } catch (e) {
        if (!cancelled) setError(e.message || "Unlock could not start.");
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [target, label]);

  useEffect(() => {
    if (!data || data.unlocked) return;
    const stage = Number(data.stage) || 0;
    const active = stage === 0 ? 1 : 2;
    if (!started[active] || remaining[active] <= 0) return;
    const id = setInterval(() => {
      setRemaining((r) => ({ ...r, [active]: Math.max(0, r[active] - 1) }));
    }, 1000);
    return () => clearInterval(id);
  }, [data, started[1], started[2], remaining[1], remaining[2]]);

  const openAd = async (stage, index, url) => {
    setStageError("");
    window.open(url, "_blank", "noopener,noreferrer");
    const current = phase[stage] || "idle";
    setPhase((p) => ({ ...p, [stage]: current === "failed" ? "retry" : "running" }));
    setClicks((c) => ({ ...c, [stage]: c[stage].includes(index) ? c[stage] : [...c[stage], index] }));
    setStarted((s) => ({ ...s, [stage]: true }));
    try {
      await base44.functions.invoke("unlockVisit", { token, stage, index });
    } catch (e) {}
  };

  const complete = async (stage) => {
    const links = (stage === 1 ? data?.stage1_links : data?.stage2_links) || [];
    if (links.length > 0 && (phase[stage] || "idle") !== "retry") {
      setStageError(`Stage ${stage} needs the confirmation visit — open the sponsor link once more.`);
      return;
    }
    setCompleting(true);
    setStageError("");
    try {
      const res = await base44.functions.invoke("unlockComplete", { token, stage });
      const d = res.data || {};
      if (d.error === "wait") {
        setWaiting(true);
        setCompleting(false);
        if (retryRef.current) clearTimeout(retryRef.current);
        retryRef.current = setTimeout(() => complete(stage), 3000);
        return;
      }
      setWaiting(false);
      if (d.error === "links_pending") setStageError("Please open all sponsor links first.");
      else if (d.error === "open_ad") setStageError("Open the sponsor link first — the timer starts from it.");
      else if (d.error === "confirm_pending") setStageError("Open the sponsor link once more to confirm.");
      else if (d.error) setStageError("Unlock failed. Please try again.");
      else if (stage === 1) {
        setData((prev) => ({ ...prev, stage: 1 }));
        setStarted((s) => ({ ...s, 2: false }));
      } else {
        setData((prev) => ({ ...prev, unlocked: true }));
        onUnlocked(token);
      }
    } catch (e) {
      setWaiting(false);
      setStageError("Unlock failed. Please try again.");
    }
    setCompleting(false);
  };

  useEffect(() => () => { if (retryRef.current) clearTimeout(retryRef.current); }, []);

  // Timer + clicks done hone par "Visit 2 pending" state, doosri visit par verify
  useEffect(() => {
    if (!data || data.unlocked) return;
    const stage = Number(data.stage) || 0;
    const st = stage === 0 ? 1 : 2;
    const links = (st === 1 ? data.stage1_links : data.stage2_links) || [];
    const allClicked = links.every((_, i) => clicks[st].includes(i));
    if (!started[st] || remaining[st] > 0 || !allClicked) return;
    const current = phase[st] || "idle";
    if (current === "running") {
      setPhase((p) => ({ ...p, [st]: "failed" }));
      return;
    }
    if (current === "retry" && !waiting && !completing) {
      const id = setTimeout(() => complete(st), 800);
      return () => clearTimeout(id);
    }
  }, [data, started, remaining, clicks, phase, waiting, completing]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] py-14 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Preparing unlock…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-5 text-center text-sm text-destructive">
        {error}
      </div>
    );
  }

  if (!data) return null;

  const stage = data.unlocked ? 2 : Number(data.stage) || 0;
  const step = stage === 0 ? 1 : 2;
  const links = step === 1 ? data.stage1_links || [] : data.stage2_links || [];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-primary/[0.07] px-4 py-3">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
          <Lock className="h-4 w-4 text-primary" /> Unlock to watch
        </p>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Unlock once, watch anytime
        </span>
      </div>

      <div className="flex items-center gap-2">
        {[1, 2].map((n) => (
          <div key={n} className="flex-1">
            <div className={`h-1.5 rounded-full ${stage >= n ? "bg-emerald-400" : n === step ? "bg-gradient-to-r from-primary to-accent" : "bg-white/10"}`} />
            <p className={`mt-1.5 text-[11px] ${stage >= n || n === step ? "text-foreground/80" : "text-muted-foreground"}`}>Stage {n}</p>
          </div>
        ))}
      </div>

      <CreditUnlock token={token} onUnlocked={() => onUnlocked(token)} />

      <StageCard
        step={step}
        title={step === 1 ? "Open the first sponsor link" : "Final step — open the last sponsor link"}
        links={links}
        seconds={step === 1 ? data.stage1_visible || 15 : data.stage2_visible || 15}
        remaining={remaining[step]}
        started={started[step]}
        clicks={clicks[step]}
        phase={phase[step]}
        onOpen={(i, url) => openAd(step, i, url)}
        onComplete={() => complete(step)}
        completing={completing}
        waiting={waiting}
        error={stageError}
      />

      <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Ticket className="h-3 w-3" /> Friends ke invite se free unlocks milte hain — credits automatically apply hote hain.
      </p>
    </div>
  );
}