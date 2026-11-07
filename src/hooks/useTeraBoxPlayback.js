import { useEffect, useRef, useState } from 'react';

export default function useTeraBoxPlayback(file, onFailure, onProgress, getPosition) {
  const videoRef = useRef(null);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const nativeHls = !!video.canPlayType('application/vnd.apple.mpegurl');
    const sources = file.sources.filter((source) => source.type !== 'hls' || nativeHls);
    let timer, disposed = false, failed = false, sourceIndex = -1, resumeAt = 0, lastTime = -1;
    const clear = () => clearTimeout(timer);
    const fail = () => {
      if (disposed || failed) return;
      clear();
      sourceIndex++;
      if (sourceIndex >= sources.length) { failed = true; onFailure(); return; }
      resumeAt = getPosition();
      lastTime = -1;
      setStatus('loading');
      video.src = sources[sourceIndex].url;
      video.load();
      // Fresh TeraBox link resolve hone me 15s se zyada lag sakta hai — jaldi na haaro
      timer = setTimeout(fail, 22000);
    };
    const waiting = () => {
      if (disposed || failed || video.paused || video.ended) return;
      setStatus('buffering');
      clear();
      timer = setTimeout(() => { if (!video.paused && !video.ended) fail(); }, 20000);
    };
    const metadata = () => {
      if (resumeAt > 0 && Number.isFinite(video.duration) && video.duration > 0) video.currentTime = Math.min(resumeAt, Math.max(0, video.duration - 0.5));
    };
    const ready = () => { clear(); setStatus(video.paused ? 'ready' : 'playing'); };
    const pause = () => { clear(); setStatus(video.ended ? 'ended' : 'paused'); };
    const progress = () => {
      if (video.readyState < 2 || failed) return;
      if (video.currentTime > lastTime + 0.1) { lastTime = video.currentTime; clear(); }
      onProgress(video.currentTime);
    };
    const listeners = { error: fail, waiting, stalled: waiting, seeking: waiting, loadedmetadata: metadata, canplay: ready, playing: ready, pause, ended: pause, timeupdate: progress };
    Object.entries(listeners).forEach(([event, handler]) => video.addEventListener(event, handler));
    fail();
    return () => {
      disposed = true; clear();
      Object.entries(listeners).forEach(([event, handler]) => video.removeEventListener(event, handler));
      video.pause(); video.removeAttribute('src'); video.load();
    };
  }, [file, onFailure, onProgress, getPosition]);
  return { videoRef, status };
}