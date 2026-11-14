import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LogOut, Loader2, AlertTriangle, Settings, ShieldCheck } from "lucide-react";
import Seo from "@/components/Seo";
import LoginCard from "@/components/admin-console/LoginCard";
import ReadinessCard from "@/components/admin-console/ReadinessCard";
import WorkerCard from "@/components/admin-console/WorkerCard";
import { adminRequest, adminPaths } from "@/lib/adminApi";

export default function AdminConsole() {
  const [state, setState] = useState({ loading: true, ready: true, authed: false, email: "" });

  const check = async () => {
    try {
      const s = await adminRequest(adminPaths.session);
      setState({ loading: false, ready: s.ready !== false, authed: !!s.authenticated, email: s.email || "" });
    } catch {
      setState({ loading: false, ready: false, authed: false, email: "" });
    }
  };

  useEffect(() => {
    check();
  }, []);

  const logout = async () => {
    await adminRequest(adminPaths.logout, { method: "POST" }).catch(() => {});
    check();
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Seo title="Admin console" path="/admin-console" noindex />

      {state.loading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !state.ready ? (
        <div className="neon-panel p-6">
          <AlertTriangle className="h-6 w-6 text-primary" />
          <h1 className="mt-3 font-heading text-lg font-semibold">Backend not reachable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ye console Vercel deployment par chalta hai. Env variables add karke deploy karo, phir{" "}
            <Link to="/setup" className="font-semibold text-primary hover:underline">/setup</Link> se admin banao.
          </p>
        </div>
      ) : !state.authed ? (
        <LoginCard onDone={check} />
      ) : (
        <div className="space-y-4">
          <header className="neon-panel flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/15 text-primary neu-soft">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-heading text-base font-semibold tracking-tight">Admin console</h1>
                <p className="text-[11px] text-muted-foreground">{state.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-2 text-xs font-semibold neu-soft"
              >
                <Settings className="h-3.5 w-3.5" /> App admin panel
              </Link>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 rounded-xl bg-card px-3 py-2 text-xs font-semibold text-muted-foreground neu-soft"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          </header>

          <ReadinessCard />
          <WorkerCard />

          <p className="pb-2 text-center text-[11px] text-muted-foreground">
            Setup locked hai — is deployment par sirf ek admin ban sakta hai.
          </p>
        </div>
      )}
    </div>
  );
}