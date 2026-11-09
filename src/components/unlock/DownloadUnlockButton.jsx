import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2 } from "lucide-react";

// Site ka har download button isi se guzarta hai — pehle unlock, phir link
export default function DownloadUnlockButton({ url, label, className = "", children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("downloadUnlock", { url, label });
      const d = res.data || {};
      if (d.token) navigate(`/unlock?token=${d.token}`);
      else setError(d.error === "not_configured" ? "Unlock is not set up yet." : "Could not start the unlock.");
    } catch (e) {
      setError("Could not start the unlock.");
    }
    setBusy(false);
  };

  return (
    <button type="button" onClick={start} disabled={busy} title={error || undefined} className={className}>
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : children}
    </button>
  );
}