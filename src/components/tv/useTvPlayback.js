import { useEffect, useMemo, useRef, useState } from "react";
import { buildTvSources, inspectTvSource } from "@/components/tv/tvPlaybackSources";
import startTvEngine from "@/components/tv/tvEngines";

export default function useTvPlayback(channel, videoRef) {
  const sources = useMemo(() => buildTvSources(channel), [channel]);
  const inspections = useRef(new Map());
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState("loading");
  const [failure, setFailure] = useState("");
  const [format, setFormat] = useState("");

  useEffect(() => {
    const source = sources[index];
    const video = videoRef.current;
    if (!source || !video) return;
    let active = true;
    let advancing = false;
    let stop = () => {};
    let startupTimer;
    let stallTimer;
    const clearTimers = () => { clearTimeout(startupTimer); clearTimeout(stallTimer); };
    const destroy = () => { const previous = stop; stop = () => {}; previous(); };
    const cancelled = () => !active || advancing;
    const fail = (message) => {
      if (cancelled()) return;
      advancing = true;
      clearTimers();
      destroy();
      setFailure(message);
      if (index + 1 < sources.length) setIndex(index + 1);
      else setState("error");
    };
    const ready = () => {
      if (cancelled()) return;
      clearTimeout(startupTimer);
      setState(video.paused ? "ready" : "live");
    };
    const playing = () => { if (!cancelled()) { clearTimers(); setState("live"); } };
    const waiting = () => {
      if (cancelled() || video.paused) return;
      setState("buffering");
      clearTimeout(stallTimer);
      stallTimer = window.setTimeout(() => fail("The stream stopped providing playable video. It may be unavailable or blocked in this location."), 20000);
    };
    const paused = () => { clearTimeout(stallTimer); if (!cancelled() && video.readyState >= 2) setState("ready"); };
    const mediaError = () => fail(video.error?.code === 4
      ? "This browser cannot decode this stream, or the host did not return playable media."
      : "The video request failed. The host, network, or media codec may be unavailable here.");
    const play = () => {
      if (cancelled()) return;
      video.play().catch((error) => {
        if (cancelled() || error.name === "AbortError") return;
        if (error.name === "NotAllowedError") setState("ready");
        else mediaError();
      });
    };
    const events = { loadeddata: ready, playing, waiting, stalled: waiting, pause: paused, error: mediaError };
    Object.entries(events).forEach(([name, handler]) => video.addEventListener(name, handler));
    setState("loading");
    setFailure("");
    (async () => {
      try {
        if (!inspections.current.has(source.original)) inspections.current.set(source.original, inspectTvSource(source));
        const info = await inspections.current.get(source.original);
        if (cancelled()) return;
        if (source.delivery === "relay" && info.error) { fail(info.error); return; }
        const detected = info.format && info.format !== "auto" ? info.format : source.format;
        setFormat(detected === "hls" ? "HLS" : detected === "native" ? "HTML5" : "MPEG-TS / FLV");
        const cleanup = await startTvEngine(video, { ...source, format: detected }, { fail, play, cancelled });
        if (cancelled()) { cleanup(); return; }
        stop = cleanup;
        if (video.readyState < 2) startupTimer = window.setTimeout(() => fail("No playable video arrived within 20 seconds. This can be a source, network, location, or codec issue."), 20000);
      } catch (error) {
        fail(error.message || "The playback engine could not start.");
      }
    })();
    return () => {
      active = false;
      clearTimers();
      Object.entries(events).forEach(([name, handler]) => video.removeEventListener(name, handler));
      destroy();
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [sources, index, attempt, videoRef]);

  const retry = () => { inspections.current.clear(); setIndex(0); setAttempt((value) => value + 1); };
  return { state, failure, format, index, total: sources.length, retry };
}