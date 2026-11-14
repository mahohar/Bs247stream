import { useState } from "react";
import { Link } from "react-router-dom";
import { Lock, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { adminRequest, adminPaths } from "@/lib/adminApi";

export default function LoginCard({ onDone }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notSetup, setNotSetup] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotSetup(false);
    try {
      await adminRequest(adminPaths.login, { method: "POST", body: { email, password } });
      onDone();
    } catch (err) {
      setNotSetup(err.code === "not_setup");
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="neon-panel mx-auto w-full max-w-md p-6 sm:p-8">
      <div className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/15 text-primary neu-soft">
        <Lock className="h-5 w-5" />
      </div>
      <h1 className="mt-4 font-heading text-xl font-semibold tracking-tight">Admin sign in</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        This deployment has one admin account, created on first setup.
      </p>

      <div className="mt-6 space-y-3">
        <Input
          type="email"
          autoComplete="username"
          placeholder="Admin email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="bg-input/60"
          required
        />
        <Input
          type="password"
          autoComplete="current-password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="bg-input/60"
          required
        />
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity disabled:opacity-60"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {busy ? "Signing in…" : "Sign in"}
      </button>

      {notSetup && (
        <Link to="/setup" className="mt-4 block text-center text-xs font-semibold text-primary hover:underline">
          Create the first admin account
        </Link>
      )}
    </form>
  );
}