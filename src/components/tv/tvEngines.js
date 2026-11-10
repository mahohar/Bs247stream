import loadTvLibrary from "@/components/tv/tvLibraries";

export default async function startTvEngine(video, source, { fail, play, cancelled }) {
  const format = source.format;
  if (format === "native" || (format === "hls" && video.canPlayType("application/vnd.apple.mpegurl"))) {
    if (cancelled()) return () => {};
    video.src = source.url;
    video.load();
    play();
    return () => {};
  }
  if (format === "hls") {
    const Hls = await loadTvLibrary("hls");
    if (cancelled()) return () => {};
    if (!Hls.isSupported()) throw new Error("This browser does not support HLS playback. Try an updated browser.");
    const hls = new Hls({ maxBufferLength: 20, enableWorker: true, lowLatencyMode: false, manifestLoadingTimeOut: 10000, manifestLoadingMaxRetry: 0, levelLoadingMaxRetry: 1, fragLoadingMaxRetry: 1 });
    let recovered = false;
    hls.on(Hls.Events.MANIFEST_PARSED, play);
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (!data.fatal || cancelled()) return;
      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
        recovered = true;
        hls.recoverMediaError();
        return;
      }
      const code = data.response?.code || data.networkDetails?.status;
      fail(code ? `The stream request returned HTTP ${code}.` : `HLS playback failed (${data.details || data.type}). The stream or its codec may not be supported here.`);
    });
    hls.attachMedia(video);
    hls.loadSource(source.url);
    return () => hls.destroy();
  }
  const mpegts = await loadTvLibrary("mpegts");
  if (cancelled()) return () => {};
  if (!mpegts.getFeatureList().mseLivePlayback) throw new Error("This browser does not support MPEG-TS/FLV live playback. Try an updated Chrome, Edge, or Safari.");
  const player = mpegts.createPlayer({ type: format === "flv" ? "flv" : format === "mpegts" ? "mpegts" : "mse", url: source.url, isLive: true }, {
    enableWorker: true, lazyLoad: false, autoCleanupSourceBuffer: true, autoCleanupMaxBackwardDuration: 30, autoCleanupMinBackwardDuration: 10,
  });
  player.on(mpegts.Events.ERROR, (type, detail, info) => {
    if (cancelled()) return;
    fail(info?.code ? `The stream request returned HTTP ${info.code}.` : `MPEG-TS/FLV playback failed (${detail || type}). A blocked request or unsupported codec can cause this.`);
  });
  player.attachMediaElement(video);
  player.load();
  play();
  return () => { player.unload(); player.detachMediaElement(); player.destroy(); };
}