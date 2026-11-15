import { useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { ensureIdentity } from "@/lib/deviceIdentity";
import { AlertTriangle, CheckCircle2, ImagePlus, Loader2, Send, X } from "lucide-react";

const TYPES = [
  { id: "playback", label: "Video or player" },
  { id: "unlock", label: "Unlock / timer" },
  { id: "bot", label: "Telegram bot" },
  { id: "account", label: "Credits or account" },
  { id: "other", label: "Something else" },
];

const MAX_MB = 6;

export default function ReportIssueCard() {
  const [type, setType] = useState("playback");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const inputRef = useRef(null);

  const clearFile = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const pickFile = (f) => {
    setError("");
    if (!f) return;
    if (!/^image\//.test(f.type)) {
      setError("Please choose an image file for the screenshot.");
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`Screenshot must be smaller than ${MAX_MB} MB.`);
      return;
    }
    clearFile();
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async () => {
    setError("");
    if (message.trim().length < 10) {
      setError("Please describe the issue in at least 10 characters.");
      return;
    }
    setBusy(true);
    try {
      let shot_uri = "";
      if (file) {
        const up = await base44.integrations.Core.UploadPrivateFile({ file });
        shot_uri = up.file_uri || "";
      }
      const identity = await ensureIdentity().catch(() => null);
      const res = await base44.functions.invoke("supportReport", {
        category: type,
        message: message.trim(),
        contact: contact.trim(),
        device_id: identity?.device_id || "",
        page_path: window.location.pathname,
        screenshot_uri: shot_uri,
      });
      const d = res.data || {};
      if (d.error === "rate_limited") {
        setError("Several reports were already sent from this browser. Please try again after an hour.");
      } else if (d.error) {
        setError("The report could not be sent. Please try again.");
      } else {
        setDone(true);
      }
    } catch (e) {
      setError("The report could not be sent. Please check your connection and try again.");
    }
    setBusy(false);
  };

  if (done) {
    return (
      <section className="neon-card p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Report received</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Your report is with our team. If you left a Telegram username or email, we will reply there.
            </p>
            <button
              type="button"
              onClick={() => {
                setDone(false);
                setMessage("");
                setContact("");
                clearFile();
              }}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-foreground/80 transition-colors hover:border-primary/40 hover:text-primary"
            >
              Send another report
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="report" className="neon-card scroll-mt-6 p-5 sm:p-7">
      <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Report a problem</h2>
      <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Tell us what went wrong and add a screenshot if you have one. Reports go straight to our Telegram
        support channel.
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Issue type</p>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setType(t.id)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  type === t.id
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-white/10 bg-white/[0.03] text-foreground/70 hover:border-white/25"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="report-message" className="mb-2 block text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            What happened
          </label>
          <textarea
            id="report-message"
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
            rows={4}
            placeholder="Example: The stream on /plex/watch/movie/550 stops after 2 minutes on every server."
            className="w-full resize-y rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary/50 focus:outline-none"
          />
          <p className="mt-1 text-right text-[11px] text-muted-foreground">{message.length}/2000</p>
        </div>

        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Screenshot (optional)</p>
          {preview ? (
            <div className="relative inline-block">
              <img src={preview} alt="Screenshot preview" className="max-h-40 rounded-xl border border-white/10" />
              <button
                type="button"
                onClick={clearFile}
                aria-label="Remove screenshot"
                className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-slate-900 text-white ring-1 ring-white/20"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-3.5 py-2.5 text-xs font-medium text-foreground/75 transition-colors hover:border-primary/40 hover:text-primary"
            >
              <ImagePlus className="h-4 w-4" /> Add a screenshot
            </button>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Images only, up to {MAX_MB} MB. Stored privately and only our team can open them.
          </p>
        </div>

        <div>
          <label htmlFor="report-contact" className="mb-2 block text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            Contact for a reply (optional)
          </label>
          <input
            id="report-contact"
            value={contact}
            onChange={(e) => setContact(e.target.value.slice(0, 140))}
            placeholder="Telegram @username or email"
            className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary/50 focus:outline-none"
          />
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-400/10 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary to-accent px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform hover:scale-[1.01] disabled:opacity-60 sm:w-auto"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {busy ? "Sending report…" : "Send report"}
        </button>
      </div>
    </section>
  );
}