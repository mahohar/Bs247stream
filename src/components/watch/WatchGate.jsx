import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Lock, Loader2, ShieldCheck } from "lucide-react";

// Har video (plex ya stream) unlock ke baad hi chalta hai — download jaisa hi gate
const passKey = (path) => `Bs247_watch_pass:${path}`;

function toPath(url) {
  try {
    const u = new URL(url);
    const p = new URLSearchParams(u.search);
    p.delete("pass");
    const s = p.toString();
    return u.pathname + (s ? `?${s}` : "");
  } catch (e) {
    return "";
  }
}

import { savePlace } from '@/lib/playbackMemory';
export default function WatchGate({ label, children }) {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const pass = params.get("pass") || "";

  const cleanQuery = useMemo(() => {
    const p = new URLSearchParams(params);
    p.delete("pass");
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [params]);

  const path = `${pathname}${cleanQuery}`;
  const [status, setStatus] = useState("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    let token = pass;
    if (!token) {
      try { token = sessionStorage.getItem(passKey(path)) || ""; } catch (e) { token = ""; }
    }
    if (!token) {
      setStatus("locked");
      return;
    }

    setStatus("checking");
    base44.functions
      .invoke("unlockCheck", { token })
      .then((res) => {
        if (!alive) return;
        const d = res.data || {};
        const dlPath = toPath(d.download_url);
        // Download-style unlock (watch link) ya movie unlock (stream_path) — dono pass dete hain
        const sameWatch = dlPath === path;
        const sameMovie =
          !!d.stream_path && (path === d.stream_path || path.startsWith(`${d.stream_path}?`));
        const ok = d.unlocked && !d.expired && (sameWatch || sameMovie);
        if (ok) {
          try { sessionStorage.setItem(passKey(path), token); } catch (e) {}
          setStatus("open");
        } else {
          try { sessionStorage.removeItem(passKey(path)); } catch (e) {}
          setStatus("locked");
        }
      })
      .catch(() => { if (alive) setStatus("locked"); });

    return () => { alive = false; };
  }, [pass, path]);

  const unlock = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("downloadUnlock", {
        url: `${window.location.origin}${path}`,
        label: label || "Watch video",
      });
      const d = res.data || {};
      if (d.token) navigate(`/unlock?token=${d.token}`);
      else setError(d.error === "not_configured" ? "Unlock is not set up yet." : "Could not start the unlock.");
    } catch (e) {
      setError("Could not start the unlock.");
    }
    setBusy(false);
  };

  useEffect(() => { if(status === 'open' && /^\/(cine|stream)(\/|$)/.test(window.location.pathname)) savePlace(label.replace(/^Watch (or download )?/,'')); }, [status,label]);
  if (status === "open") return children;

  if (status === "checking") {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-white/10 bg-black/40">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="neon-panel p-6 text-center sm:p-9">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-accent text-primary-foreground neu-glow">
        <Lock className="h-6 w-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold tracking-tight sm:text-xl">Unlock to watch this video</h2>
      <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
        Watching is locked just like downloads. Finish the two short sponsor stages once and the player
        opens right here on this page.
      </p>
      <button
        type="button"
        onClick={unlock}
        disabled={busy}
        className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent px-6 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-70"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
        {busy ? "Opening unlock…" : "Unlock to watch"}
      </button>
      <p className="mt-3 inline-flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Takes about a minute · ads keep Bs247 free
      </p>
      {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
    </div>
  );
}