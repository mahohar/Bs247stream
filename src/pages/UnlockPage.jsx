import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, XCircle, FileVideo, Film, Lock, ShieldCheck } from "lucide-react";
import StageCard from "@/components/unlock/StageCard";
import UnlockResult from "@/components/unlock/UnlockResult";
import CreditUnlock from "@/components/unlock/CreditUnlock";
import BannerSlot from "@/components/home/BannerSlot";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function UnlockPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  const [started1, setStarted1] = useState(false);
  const [started2, setStarted2] = useState(false);
  const [remaining1, setRemaining1] = useState(0);
  const [remaining2, setRemaining2] = useState(0);
  const [clicks1, setClicks1] = useState([]);
  const [clicks2, setClicks2] = useState([]);

  const [completing, setCompleting] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [stageError, setStageError] = useState("");
  const retryRef = useRef(null);

  // idle → running (visit 1: ad opened) → failed (awaiting visit 2) → retry (visit 2 done, confirm)
  const [phase, setPhase] = useState({ 1: "idle", 2: "idle" });
  const [noteOpen, setNoteOpen] = useState(false);

  const [banners, setBanners] = useState({});

  useEffect(() => {
    if (!token) { setError("The unlock link is missing."); setLoading(false); return; }
    (async () => {
      try {
        const res = await base44.functions.invoke("unlockCheck", { token });
        const d = res.data || {};
        if (d.error === "invalid_token") setError("This unlock link is invalid.");
        else if (d.expired) setError("This link has expired. Please search again in the bot.");
        else if (d.error) setError("Could not check the link. Please try again.");
        else {
          setData(d);
          setStarted1(!!d.stage1_started);
          setStarted2(!!d.stage2_started);
          setRemaining1(d.stage1_visible_remaining != null ? d.stage1_visible_remaining : d.stage1_visible || 15);
          setRemaining2(d.stage2_visible_remaining != null ? d.stage2_visible_remaining : d.stage2_visible || 15);
          setClicks1(d.stage1_clicks || []);
          setClicks2(d.stage2_clicks || []);
          // Confirm visit ho chuki hai to background verify resume karo
          setPhase({
            1: d.stage1_confirm ? "retry" : "idle",
            2: d.stage2_confirm ? "retry" : "idle",
          });
        }
      } catch (e) {
        setError("Could not check the link. Please try again.");
      }
      setLoading(false);
    })();
  }, [token]);

  useEffect(() => {
    if (!data || data.unlocked) return;
    const stage = Number(data.stage) || 0;
    if (stage === 0 && started1 && remaining1 > 0) {
      const id = setInterval(() => setRemaining1((s) => Math.max(0, s - 1)), 1000);
      return () => clearInterval(id);
    }
    if (stage === 1 && started2 && remaining2 > 0) {
      const id = setInterval(() => setRemaining2((s) => Math.max(0, s - 1)), 1000);
      return () => clearInterval(id);
    }
  }, [data, started1, started2, remaining1 > 0, remaining2 > 0]);

  useEffect(() => {
    base44.entities.AdBanner
      .filter({ enabled: true, placement: { $in: ["unlock_stage1", "unlock_stage2"] } }, { limit: 20 })
      .then((page) => {
        const map = {};
        (page.items || []).forEach((b) => { if (!map[b.placement]) map[b.placement] = b; });
        setBanners(map);
      })
      .catch(() => {});
  }, []);

  const openAd = async (stage, index, url) => {
    setStageError("");
    window.open(url, "_blank", "noopener,noreferrer");
    const current = phase[stage] || "idle";
    const seconds = stage === 1 ? data.stage1_visible || 15 : data.stage2_visible || 15;
    if (current === "failed" || current === "retry") {
      // Confirm visit — iske baad background timer chalta hai, user ko sirf verifying loading dikhta hai
      setPhase((p) => ({ ...p, [stage]: "retry" }));
      setNoteOpen(true);
    } else {
      setPhase((p) => ({ ...p, [stage]: "running" }));
    }
    if (stage === 1) {
      setClicks1((c) => (c.includes(index) ? c : [...c, index]));
      setStarted1(true);
      if (current === "idle") setRemaining1(seconds);
    } else {
      setClicks2((c) => (c.includes(index) ? c : [...c, index]));
      setStarted2(true);
      if (current === "idle") setRemaining2(seconds);
    }
    try {
      await base44.functions.invoke("unlockVisit", { token, stage, index });
    } catch (e) {}
  };

  const complete = async (stage) => {
    const stageLinks = (stage === 1 ? data.stage1_links : data.stage2_links) || [];
    if (stageLinks.length > 0 && (phase[stage] || "idle") !== "retry") {
      // Every stage needs two sponsor visits: the first opens the ad, the second confirms it
      setStageError(`Stage ${stage} needs the confirmation visit — open the sponsor link once more.`);
      return;
    }
    setCompleting(true);
    setStageError("");
    try {
      const res = await base44.functions.invoke("unlockComplete", { token, stage });
      const d = res.data || {};
      if (d.error === "wait") {
        // Background verification keeps running quietly — no seconds are shown to the user
        setWaiting(true);
        setCompleting(false);
        if (retryRef.current) clearTimeout(retryRef.current);
        retryRef.current = setTimeout(() => complete(stage), 3000);
        return;
      }
      setWaiting(false);
      if (d.error === "links_pending") {
        setStageError("Please open all sponsor links first.");
      } else if (d.error === "open_ad") {
        setStageError("Open the sponsor link first — the timer starts from it.");
      } else if (d.error === "confirm_pending") {
        setStageError(`Stage ${stage} needs the confirmation visit — open the sponsor link once more.`);
      } else if (d.error === "expired") {
        setError("This link has expired. Please search again in the bot.");
      } else if (d.error) {
        setStageError("Unlock failed. Please try again.");
      } else if (stage === 1) {
        setData((prev) => ({ ...prev, stage: 1 }));
        setStarted2(false);
        setRemaining2(data.stage2_visible || 15);
      } else {
        setData((prev) => ({ ...prev, stage: 2, unlocked: true }));
      }
    } catch (e) {
      setWaiting(false);
      setStageError("Unlock failed. Please try again.");
    }
    setCompleting(false);
  };

  useEffect(() => () => { if (retryRef.current) clearTimeout(retryRef.current); }, []);

  // After the first click's 15s the user sees "not detected"; only the second click verifies
  useEffect(() => {
    if (!data || data.unlocked) return;
    const stageNo = Number(data.stage) || 0;
    const st = stageNo === 0 ? 1 : 2;
    const started = st === 1 ? started1 : started2;
    const left = st === 1 ? remaining1 : remaining2;
    const clicks = st === 1 ? clicks1 : clicks2;
    const links = (st === 1 ? data.stage1_links : data.stage2_links) || [];
    const allClicked = links.every((_, i) => clicks.includes(i));
    if (!started || left > 0 || !allClicked) return;
    const current = phase[st] || "idle";
    if (current === "running") {
      setPhase((p) => ({ ...p, [st]: "failed" }));
      return;
    }
    if (current === "retry" && !waiting && !completing) {
      const id = setTimeout(() => complete(st), 800);
      return () => clearTimeout(id);
    }
  }, [data, started1, started2, remaining1, remaining2, clicks1, clicks2, phase, waiting, completing]);

  useEffect(() => {
    if (data && data.unlocked) setNoteOpen(false);
  }, [data && data.unlocked]);

  const stage = data ? (data.unlocked ? 2 : Number(data.stage) || 0) : 0;
  const isMovie = data?.target_type === "movie";

  return (
    <div className="min-h-screen text-foreground">
      <Seo
        title="bs247 Unlock — Get Your File or Movie"
        description="Complete two quick sponsor stages to unlock your bs247 file or movie link."
        path="/unlock"
        noindex
      />
      <div className="mx-auto w-full max-w-xl px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-7">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-accent text-primary-foreground">
              <Lock className="h-3.5 w-3.5" />
            </span>
            bs247
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-muted-foreground">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Secure unlock
          </span>
        </div>

        {loading && (
          <div className="flex flex-col items-center py-20 text-muted-foreground">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
            <p className="mt-4 text-sm">Checking the link…</p>
          </div>
        )}

        {!loading && error && (
          <div className="neon-panel p-8 text-center">
            <XCircle className="w-9 h-9 text-rose-400 mx-auto mb-3" />
            <p className="text-sm text-foreground/90">{error}</p>
            <Link to="/" className="mt-5 inline-block text-sm font-medium text-primary underline underline-offset-4">
              Back to Home
            </Link>
          </div>
        )}

        {!loading && data && !error && (
          <div className="space-y-4">
            {/* Target card */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground">
                {isMovie ? <Film className="w-5 h-5" /> : <FileVideo className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  {isMovie ? (data.movie_type === "tv" ? "Series" : "Movie") : "Your file"}
                </div>
                <div className="truncate text-sm font-semibold sm:text-base">{data.file_name}</div>
              </div>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-2">
              {[1, 2].map((n) => {
                const done = stage >= n;
                const active = stage === n - 1;
                return (
                  <div key={n} className="flex-1">
                    <div className={`h-1.5 rounded-full ${done ? "bg-emerald-400" : active ? "bg-gradient-to-r from-primary to-accent" : "bg-white/10"}`} />
                    <div className={`mt-1.5 text-[11px] ${done || active ? "text-foreground/80" : "text-muted-foreground"}`}>
                      Stage {n}
                    </div>
                  </div>
                );
              })}
            </div>

            {!data.unlocked && (
              <CreditUnlock
                token={token}
                onUnlocked={() => setData((prev) => ({ ...prev, stage: 2, unlocked: true }))}
              />
            )}

            {data.unlocked ? (
              <UnlockResult data={data} token={token} />
            ) : stage === 0 ? (
              <StageCard
                step={1}
                title="Open the first sponsor link"
                links={data.stage1_links || []}
                seconds={data.stage1_visible || 15}
                remaining={remaining1}
                started={started1}
                clicks={clicks1}
                phase={phase[1] || "idle"}
                onOpen={(i, url) => openAd(1, i, url)}
                onComplete={() => complete(1)}
                completing={completing}
                waiting={waiting}
                error={stageError}
              >
                {banners.unlock_stage1 && (
                  <div className="mt-4"><BannerSlot banner={banners.unlock_stage1} /></div>
                )}
              </StageCard>
            ) : (
              <StageCard
                step={2}
                title="Open the second sponsor link"
                links={data.stage2_links || []}
                seconds={data.stage2_visible || 15}
                remaining={remaining2}
                started={started2}
                clicks={clicks2}
                phase={phase[2] || "idle"}
                onOpen={(i, url) => openAd(2, i, url)}
                onComplete={() => complete(2)}
                completing={completing}
                waiting={waiting}
                error={stageError}
              >
                {banners.unlock_stage2 && (
                  <div className="mt-4"><BannerSlot banner={banners.unlock_stage2} /></div>
                )}
              </StageCard>
            )}

            <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
              <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" />
              Each stage has two sponsor visits: the first opens the ad, the second confirms it. The unlock itself is verified on the server.
            </div>
          </div>
        )}
      </div>

      <Dialog open={noteOpen} onOpenChange={setNoteOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">Stay a few seconds on the sponsor page</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              This is the second sponsor visit for this stage. The sponsor page opens in a new tab — stay
              there a few seconds, then come back here. Verification finishes in the background and the
              stage unlocks by itself.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-xs leading-relaxed text-foreground/80">
            1. Press the sponsor link button — the page opens in a new tab
            <br />
            2. Stay on that page for a few seconds
            <br />
            3. Come back here — the stage unlocks on its own
          </div>
          <DialogFooter>
            <Button
              onClick={() => setNoteOpen(false)}
              className="w-full rounded-xl bg-gradient-to-r from-primary to-accent text-primary-foreground hover:opacity-95"
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SiteFooter />
    </div>
  );
}