import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, XCircle, FileVideo, Film, Lock, ShieldCheck } from "lucide-react";
import StageCard from "@/components/unlock/StageCard";
import UnlockResult from "@/components/unlock/UnlockResult";
import BannerSlot from "@/components/home/BannerSlot";
import SiteFooter from "@/components/SiteFooter";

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

  const [banners, setBanners] = useState({});

  useEffect(() => {
    if (!token) { setError("Unlock link missing hai."); setLoading(false); return; }
    (async () => {
      try {
        const res = await base44.functions.invoke("unlockCheck", { token });
        const d = res.data || {};
        if (d.error === "invalid_token") setError("Ye unlock link galat hai.");
        else if (d.expired) setError("Ye link expire ho gaya hai. Bot me dobara search karo.");
        else if (d.error) setError("Link check nahi ho paya. Dobara try karo.");
        else {
          setData(d);
          setStarted1(!!d.stage1_started);
          setStarted2(!!d.stage2_started);
          setRemaining1(d.stage1_visible_remaining != null ? d.stage1_visible_remaining : d.stage1_visible || 15);
          setRemaining2(d.stage2_visible_remaining != null ? d.stage2_visible_remaining : d.stage2_visible || 15);
          setClicks1(d.stage1_clicks || []);
          setClicks2(d.stage2_clicks || []);
        }
      } catch (e) {
        setError("Link check nahi ho paya. Dobara try karo.");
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
    if (stage === 1) {
      setClicks1((c) => (c.includes(index) ? c : [...c, index]));
      if (!started1) { setStarted1(true); setRemaining1(data.stage1_visible || 15); }
    } else {
      setClicks2((c) => (c.includes(index) ? c : [...c, index]));
      if (!started2) { setStarted2(true); setRemaining2(data.stage2_visible || 15); }
    }
    try {
      await base44.functions.invoke("unlockVisit", { token, stage, index });
    } catch (e) {}
  };

  const complete = async (stage) => {
    setCompleting(true);
    setStageError("");
    try {
      const res = await base44.functions.invoke("unlockComplete", { token, stage });
      const d = res.data || {};
      if (d.error === "wait") {
        // Background verify chupchap chalta rehta hai — user ko seconds nahi dikhte
        setWaiting(true);
        setCompleting(false);
        if (retryRef.current) clearTimeout(retryRef.current);
        retryRef.current = setTimeout(() => complete(stage), 3000);
        return;
      }
      setWaiting(false);
      if (d.error === "links_pending") {
        setStageError("Pehle saare sponsor links kholo.");
      } else if (d.error === "open_ad") {
        setStageError("Pehle sponsor link kholo — timer usi se shuru hota hai.");
      } else if (d.error === "expired") {
        setError("Ye link expire ho gaya hai. Bot me dobara search karo.");
      } else if (d.error) {
        setStageError("Unlock nahi ho paya. Dobara try karo.");
      } else if (stage === 1) {
        setData((prev) => ({ ...prev, stage: 1 }));
        setStarted2(false);
        setRemaining2(data.stage2_visible || 15);
      } else {
        setData((prev) => ({ ...prev, stage: 2, unlocked: true }));
      }
    } catch (e) {
      setWaiting(false);
      setStageError("Unlock nahi ho paya. Dobara try karo.");
    }
    setCompleting(false);
  };

  useEffect(() => () => { if (retryRef.current) clearTimeout(retryRef.current); }, []);

  // Front timer pura hone par unlock khud verify hone lagta hai
  useEffect(() => {
    if (!data || data.unlocked || waiting || completing) return;
    const stage = Number(data.stage) || 0;
    const started = stage === 0 ? started1 : started2;
    const left = stage === 0 ? remaining1 : remaining2;
    const clicks = stage === 0 ? clicks1 : clicks2;
    const links = (stage === 0 ? data.stage1_links : data.stage2_links) || [];
    const allClicked = links.every((_, i) => clicks.includes(i));
    if (!started || left > 0 || !allClicked) return;
    const id = setTimeout(() => complete(stage + 1), 800);
    return () => clearTimeout(id);
  }, [data, started1, started2, remaining1, remaining2, clicks1, clicks2, waiting, completing]);

  const stage = data ? (data.unlocked ? 2 : Number(data.stage) || 0) : 0;
  const isMovie = data?.target_type === "movie";

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="mx-auto w-full max-w-xl px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-7">
          <Link to="/" className="text-sm font-semibold tracking-tight text-stone-900">TeleFilter</Link>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-stone-500">
            <ShieldCheck className="w-3.5 h-3.5" /> Secure unlock
          </span>
        </div>

        {loading && (
          <div className="flex flex-col items-center py-20 text-stone-500">
            <Loader2 className="w-7 h-7 animate-spin text-stone-900" />
            <p className="mt-4 text-sm">Link check ho raha hai…</p>
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-stone-300 bg-white p-8 text-center">
            <XCircle className="w-9 h-9 text-rose-600 mx-auto mb-3" />
            <p className="text-sm text-stone-700">{error}</p>
            <Link to="/" className="mt-5 inline-block text-sm font-medium text-stone-900 underline underline-offset-2">
              Home par wapas jao
            </Link>
          </div>
        )}

        {!loading && data && !error && (
          <div className="space-y-4">
            {/* Target card */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-stone-300 bg-white p-4">
              <div className="w-11 h-11 shrink-0 rounded-xl bg-stone-900 flex items-center justify-center">
                {isMovie ? <Film className="w-5 h-5 text-stone-50" /> : <FileVideo className="w-5 h-5 text-stone-50" />}
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.18em] text-stone-500">
                  {isMovie ? (data.movie_type === "tv" ? "Series" : "Movie") : "Aapki file"}
                </div>
                <div className="truncate text-sm sm:text-base font-semibold text-stone-900">{data.file_name}</div>
              </div>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-2">
              {[1, 2].map((n) => {
                const done = stage >= n;
                const active = stage === n - 1;
                return (
                  <div key={n} className="flex-1">
                    <div className={`h-1.5 rounded-full ${done ? "bg-emerald-500" : active ? "bg-stone-900" : "bg-stone-200"}`} />
                    <div className={`mt-1.5 text-[11px] ${done || active ? "text-stone-700" : "text-stone-400"}`}>
                      Stage {n}
                    </div>
                  </div>
                );
              })}
            </div>

            {data.unlocked ? (
              <UnlockResult data={data} token={token} />
            ) : stage === 0 ? (
              <StageCard
                step={1}
                title="Pehla sponsor link kholo"
                links={data.stage1_links || []}
                seconds={data.stage1_visible || 15}
                remaining={remaining1}
                started={started1}
                clicks={clicks1}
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
                title="Dusra sponsor link kholo"
                links={data.stage2_links || []}
                seconds={data.stage2_visible || 15}
                remaining={remaining2}
                started={started2}
                clicks={clicks2}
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

            <div className="flex items-start gap-2 rounded-xl bg-stone-100 px-4 py-3 text-[11px] leading-relaxed text-stone-600">
              <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              Timer complete hona ad click ka proof nahi hai — unlock sirf server par verify hota hai.
            </div>
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}