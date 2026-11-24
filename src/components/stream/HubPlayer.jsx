import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Maximize, Minimize, MonitorPlay, Pause, Play, RotateCcw, RotateCw, Smartphone, Volume2, VolumeX } from "lucide-react";
import { getHubTracks } from "@/lib/hubStream";
import { useVideoFullscreen } from "@/hooks/useVideoFullscreen";
import useTheaterMode from "@/hooks/useTheaterMode";
import useWakeLock from "@/hooks/useWakeLock";
import { recall, remember } from '@/lib/playbackMemory';
import AudioLanguageBar from "@/components/stream/AudioLanguageBar";

const fmt = (v) => {
  const t = Math.floor(Number.isFinite(v) && v > 0 ? v : 0);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
};

const clampAt = (at, total) => Math.min(Math.max(at, 0), Math.max(total - 2, 0));

// HubStream player — apne controls + audio language switch (Hindi/English/...)
export default function HubPlayer({ file, memoryKey = file?.id, onFailure }) {
  const videoRef = useRef(null);
  const wrapRef = useRef(null);
  const { full: isFull, landscape, toggle: toggleFull, rotate } = useVideoFullscreen(wrapRef);
  const { theater, toggleTheater } = useTheaterMode();
  // Video dekhte waqt phone ki screen band na ho
  useWakeLock(true);

  const pendingSeek = useRef(0);
  const stallTimer = useRef(null);

  const [meta, setMeta] = useState(null);
  const [metaError, setMetaError] = useState(false);
  const [audioIdx, setAudioIdx] = useState(0);
  const [pos, setPos] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stalled, setStalled] = useState(false);
  const [drag, setDrag] = useState(null);

  const audio = meta?.audio || [];
  const total = Number(meta?.duration) || dur;

  useEffect(() => {
    if (!file?.id) return;
    let alive = true;
    setMeta(null);
    setMetaError(false);
    setLoading(true);
    getHubTracks(file.id)
      .then((m) => { if (alive) setMeta(m); })
      .catch(() => { if (alive) setMetaError(true); });
    return () => { alive = false; };
  }, [file?.id]);

  // Stream sirf tab naya khulta hai jab audio track badle ya stream recover karna ho.
  // Seek par stream dobara load nahi hoti — isi wajah se video beech me restart hoti thi.
  const start = (stream, idx, at = 0) => {
    const v = videoRef.current;
    if (!v) return;
    clearTimeout(stallTimer.current);
    setFailed(false);
    setStalled(false);
    setLoading(true);
    setPos(at);
    pendingSeek.current = at;
    const next = new URL(stream);
    next.searchParams.set("a", String(idx));
    v.src = next.href;
    v.load();
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  };

  useEffect(() => {
    if (!meta) return;
    const first = meta.audio[0]?.index ?? 0;
    setAudioIdx(first);
    start(meta.stream, first, Number(recall('time:'+memoryKey)) || 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta]);

  useEffect(() => () => clearTimeout(stallTimer.current), []);

  // tracks na mile to official player (iframe) — audio menu uske andar hota hai
  if (metaError || !file?.id) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-800 bg-black">
        <iframe
          src={file?.play}
          title={file?.name || "Player"}
          className="h-full w-full"
          allowFullScreen
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  if (!meta) {
    return (
      <div className="grid aspect-video w-full place-items-center rounded-xl border border-slate-800 bg-black">
        <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
      </div>
    );
  }

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  // Seek usi stream ke andar hota hai — koi reload nahi, isliye position kabhi ulti nahi jaati
  const seekTo = (at) => {
    const v = videoRef.current;
    if (!v) return;
    const target = clampAt(at, total);
    setPos(target);
    try {
      v.currentTime = target;
    } catch (e) {
      /* seek support nahi — video wahin se chalti rahegi */
    }
  };

  const jump = (delta) => seekTo(pos + delta);

  const switchAudio = (idx) => {
    if (idx === audioIdx) return;
    setAudioIdx(idx);
    start(meta.stream, idx, pos);
  };

  const commitSeek = () => {
    if (drag === null) return;
    const at = drag;
    setDrag(null);
    seekTo(at);
  };

  // Buffering par stream dobara load nahi karte — warna video shuru se restart ho jaati thi.
  // Sirf ek hint dikhate hain aur reload user ke haath me rehta hai.
  const onWaiting = () => {
    setLoading(true);
    clearTimeout(stallTimer.current);
    stallTimer.current = setTimeout(() => {
      const v = videoRef.current;
      if (!v || v.paused || v.ended) return;
      setLoading(false);
      setStalled(true);
    }, 20000);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const btn = "grid h-9 w-9 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white";

  return (
    <div
      className={
        theater
          ? "fixed inset-0 z-[95] overflow-y-auto bg-slate-950"
          : "overflow-hidden rounded-xl border border-slate-800 bg-slate-900/40"
      }
    >
      <div ref={wrapRef} className="relative aspect-video w-full bg-black">
        <video
          ref={videoRef}
          className="h-full w-full bg-black"
          playsInline
          preload="metadata"
          onClick={toggle}
          onEnded={() => remember('time:'+memoryKey, 0)}
          onTimeUpdate={(e) => { const t=e.currentTarget.currentTime || 0; setPos(t); if(t>=1 && !e.currentTarget.ended && Math.floor(t)!==Math.floor(pos)) remember('time:'+memoryKey, Math.floor(t)); }}
          onLoadedMetadata={(e) => {
            setDur(e.target.duration || 0);
            if (pendingSeek.current > 0.5) {
              try {
                e.target.currentTime = pendingSeek.current;
              } catch (err) {
                /* seek support nahi */
              }
              pendingSeek.current = 0;
            }
          }}
          onCanPlay={() => { setStalled(false); setLoading(false); }}
          onPlaying={() => { clearTimeout(stallTimer.current); setStalled(false); setLoading(false); setPlaying(true); }}
          onPlay={() => setPlaying(true)}
          onPause={() => { clearTimeout(stallTimer.current); setPlaying(false); }}
          onWaiting={onWaiting}
          onEnded={() => { clearTimeout(stallTimer.current); setPlaying(false); }}
          onError={() => { clearTimeout(stallTimer.current); setStalled(false); setLoading(false); setFailed(true); if(videoRef.current?.error?.code > 1) onFailure?.(); }}
        />

        {loading && !failed && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/40">
            <Loader2 className="h-7 w-7 animate-spin text-sky-400" />
          </div>
        )}

        {failed && (
          <div className="absolute inset-0 grid place-items-center bg-black/75 px-5 text-center">
            <div className="space-y-2.5">
              <AlertTriangle className="mx-auto h-6 w-6 text-rose-400" />
              <p className="text-xs text-slate-200">This stream did not load. Try another quality below or reload.</p>
              <button
                type="button"
                onClick={() => start(meta.stream, audioIdx, pos)}
                className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {stalled && !failed && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-black/80 px-3 py-2">
            <p className="text-[11px] text-slate-200">The stream is taking long to buffer.</p>
            <button
              type="button"
              onClick={() => start(meta.stream, audioIdx, videoRef.current?.currentTime || pos)}
              className="rounded-lg bg-sky-500 px-3 py-1.5 text-[11px] font-bold text-slate-950"
            >
              Reload stream
            </button>
          </div>
        )}

        {!playing && !loading && !failed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Play"
            className="absolute inset-0 grid place-items-center bg-black/30"
          >
            <span className="grid h-14 w-14 place-items-center rounded-full bg-sky-500 text-slate-950">
              <Play className="h-6 w-6 translate-x-0.5" />
            </span>
          </button>
        )}
      </div>

      <div className="space-y-2 px-2.5 py-2.5">
        <input
          type="range"
          min="0"
          max={total || 100}
          step="0.5"
          value={drag ?? Math.min(pos, total || 100)}
          onChange={(e) => setDrag(Number(e.target.value))}
          onPointerUp={commitSeek}
          onTouchEnd={commitSeek}
          onKeyUp={commitSeek}
          className="h-1.5 w-full cursor-pointer accent-sky-500"
          aria-label="Seek"
        />

        <div className="flex items-center gap-1">
          <button type="button" onClick={toggle} className={btn} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button type="button" onClick={() => jump(-10)} className={btn} aria-label="Back 10 seconds">
            <RotateCcw className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => jump(10)} className={btn} aria-label="Forward 10 seconds">
            <RotateCw className="h-4 w-4" />
          </button>
          <button type="button" onClick={toggleMute} className={btn} aria-label={muted ? "Unmute" : "Mute"}>
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <span className="ml-1 text-[11px] tabular-nums text-slate-400">
            {fmt(drag ?? pos)} / {fmt(total)}
          </span>
          <button
            type="button"
            onClick={toggleTheater}
            className={`${btn} ml-auto`}
            aria-label={theater ? "Exit theater mode" : "Theater mode"}
          >
            {theater ? <Minimize className="h-4 w-4" /> : <MonitorPlay className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={rotate}
            className={btn}
            aria-label={landscape ? "Rotate to portrait" : "Rotate to landscape"}
          >
            <Smartphone className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleFull}
            className={btn}
            aria-label={isFull ? "Exit fullscreen" : "Fullscreen"}
          >
            {isFull ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </button>
        </div>

        <AudioLanguageBar tracks={audio} active={audioIdx} onChange={switchAudio} />

        {audio.length <= 1 && (
          <p className="text-[10px] text-slate-500">This file has a single audio track.</p>
        )}
      </div>
    </div>
  );
}