import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, Loader2, Lock, AlertTriangle } from "lucide-react";
import Seo from "@/components/Seo";
import { Input } from "@/components/ui/input";
import { adminRequest, adminPaths } from "@/lib/adminApi";

export default function AdminSetup() {
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, locked: false, authed: false, ready: true });
  const [form, setForm] = useState({ email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    adminRequest(adminPaths.session)
      .then((s) => setState({ loading: false, locked: !!s.setup_locked, authed: !!s.authenticated, ready: s.ready !== false }))
      .catch(() => setState({ loading: false, locked: false, authed: false, ready: false }));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Both passwords must match.");
    setBusy(true);
    try {
      await adminRequest(adminPaths.setup, { method: "POST", body: { email: form.email, password: form.password } });
      navigate("/admin-console", { replace: true });
    } catch (err) {
      setError(err.message);
      if (err.code === "locked") setState((s) => ({ ...s, locked: true }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-10 sm:px-6">
      <Seo title="Admin setup" path="/setup" noindex />
      <Link to="/" className="text-xs font-medium text-muted-foreground hover:text-primary">← Back to app</Link>

      {state.loading ? (
        <div className="mt-16 grid place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !state.ready ? (
        <div className="neon-panel mt-6 p-6">
          <AlertTriangle className="h-6 w-6 text-primary" />
          <h1 className="mt-3 font-heading text-lg font-semibold">Backend not reachable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ye page sirf Vercel deployment par kaam karta hai. Pehle Vercel par env variables add karke deploy karo,
            phir isi site se <b>/setup</b> kholo.
          </p>
        </div>
      ) : state.locked ? (
        <div className="neon-panel mt-6 p-6">
          <Lock className="h-6 w-6 text-primary" />
          <h1 className="mt-3 font-heading text-lg font-semibold">Setup is locked</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Is deployment ka admin pehle hi ban chuka hai. Naya admin banane ka rasta band hai — sirf wahi admin
            sign in kar sakta hai.
          </p>
          <Link
            to="/admin-console"
            className="mt-5 inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            {state.authed ? "Open admin console" : "Admin sign in"}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="neon-panel mt-6 p-6 sm:p-8">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/15 text-primary neu-soft">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-4 font-heading text-xl font-semibold tracking-tight">Create the admin account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ye ek hi baar hota hai. Save karte hi setup lock ho jayega — koi doosra admin nahi ban sakega.
          </p>

          <div className="mt-6 space-y-3">
            <Input
              type="email"
              autoComplete="username"
              placeholder="Admin email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="bg-input/60"
              required
            />
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="Password (min 8 characters)"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="bg-input/60"
              required
            />
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="Confirm password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              className="bg-input/60"
              required
            />
          </div>

          {error && (
            <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Creating…" : "Create admin & lock setup"}
          </button>
        </form>
      )}
    </div>
  );
}