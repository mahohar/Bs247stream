import { useEffect, useRef, useState } from "react";

export default function useCinemaPlayback(sources) {
  const [active, setActive] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const frame = useRef(null);
  const confirmed = useRef(false);
  const source = sources[active] || sources[0];
  const url = source?.url;
  const signature = sources.map((item) => item.url).join("|");

  useEffect(() => { setActive(0); }, [signature]);
  useEffect(() => {
    setLoading(true);
    setSlow(false);
    confirmed.current = false;
    const timeout = setTimeout(() => {
      setLoading(false);
      if (!confirmed.current) setSlow(true);
    }, 20000);
    const onMessage = (event) => {
      // Sandbox hata hai to provider apne origin par redirect kar sakta hai —
      // isliye sirf ye dekha jata hai ki message hamare hi frame se aaya hai.
      if (!url || event.source !== frame.current?.contentWindow) return;
      let payload = event.data;
      if (typeof payload === "string") {
        try { payload = JSON.parse(payload); } catch { return; }
      }
      const data = payload?.data && typeof payload.data === "object" ? payload.data : payload;
      if (data?.event !== "play" && !(data?.event === "timeupdate" && Number(data.currentTime) > 0)) return;
      confirmed.current = true;
      clearTimeout(timeout);
      setLoading(false);
      setSlow(false);
    };
    window.addEventListener("message", onMessage);
    return () => { clearTimeout(timeout); window.removeEventListener("message", onMessage); };
  }, [url, revision]);

  const pick = (index) => { setActive(index); if (index === active) setRevision((r) => r + 1); };
  return {
    active, source, frame, loading, slow, key: `${url}:${revision}`, pick,
    loaded: () => setLoading(false),
    failed: () => { setLoading(false); setSlow(true); },
    next: () => pick((active + 1) % sources.length),
    reload: () => setRevision((r) => r + 1),
  };
}