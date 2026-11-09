import { useState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ERRORS = {
  confirm_required: "Please type your account email.",
  email_mismatch: "That email does not match the account you are signed in with.",
  unauthorized: "Your session expired. Please sign in again.",
};

export default function DeleteAccountCard() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const close = (next) => {
    setOpen(next);
    if (!next) {
      setEmail("");
      setAck(false);
      setError("");
    }
  };

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await base44.functions.invoke("deleteAccount", { confirm_email: email.trim() });
      if (res.data?.ok) {
        await base44.auth.logout("/");
        return;
      }
      setError(ERRORS[res.data?.error] || "Could not delete the account. Please try again.");
    } catch (e) {
      setError(ERRORS[e?.response?.data?.error] || "Could not delete the account. Please try again.");
    }
    setBusy(false);
  };

  return (
    <section className="mt-4 select-none rounded-3xl border border-destructive/30 bg-destructive/[0.06] p-5 sm:p-7">
      <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-destructive">
        <AlertTriangle className="h-4 w-4" /> Delete account
      </h2>
      <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
        Remove your bs247 account, its credits and referral history. This cannot be undone and your
        remaining free unlocks are lost.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/20"
      >
        <Trash2 className="h-3.5 w-3.5" /> Delete my account
      </button>

      <Dialog open={open} onOpenChange={close}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              Confirm it is you: type the email you signed up with, then approve the deletion.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your account email"
              type="email"
              autoComplete="off"
              disabled={busy}
            />
            <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
              <input
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                disabled={busy}
                className="mt-0.5 h-4 w-4 shrink-0 accent-destructive"
              />
              I understand this permanently deletes my account and cannot be undone.
            </label>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="secondary" onClick={() => close(false)} disabled={busy}>
              Cancel
            </Button>
            <Button
              onClick={confirm}
              disabled={busy || !ack || !email.trim()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}