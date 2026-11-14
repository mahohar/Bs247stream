import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, RefreshCw, Loader2 } from "lucide-react";
import { fetchHealth } from "@/lib/adminApi";

const ROWS = [
  { group: "env", key: "app_id", label: "Base44 app id" },
  { group: "env", key: "api_token", label: "Base44 API token" },
  { group: "env", key: "cron_secret", label: "Cron secret" },
  { group: "env", key: "admin_session_secret", label: "Admin session secret" },
  { group: "database", key: "ok", label: "Database reachable" },
  { group: "telegram", key: "ok", label: "Telegram bot working" },
  { group: "admin", key: "locked", label: "Admin locked" },
];

export default function ReadinessCard() {
  const [state, setState] = useState({ loading: true, data: null, error: "" });

  const load = async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const data = await fetchHealth();
      setState({ loading: false, data, error: "" });
    } catch {
      setState({ loading: false, data: null, error: "Deployment not reachable." });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const checks = (state.data && state.data.checks) || {};

  return (
    <section className="neon-panel p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-sm font-semibold tracking-tight">Deployment readiness</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Missing cheezein Vercel → Settings → Environment Variables mein add karo.
          </p>
        </div>
        <button
          onClick={load}
          className="rounded-lg bg-card p-2 text-muted-foreground neu-soft transition-colors hover:text-primary"
          aria-label="Refresh"
        >
          {state.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        </button>
      </div>

      {state.error ? (
        <p className="mt-4 text-xs text-destructive">{state.error}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {ROWS.map((row) => {
            const value = checks[row.group] ? checks[row.group][row.key] : undefined;
            const ok = Boolean(value);
            return (
              <li key={`${row.group}-${row.key}`} className="flex items-center gap-2 text-xs">
                {ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                )}
                <span className={ok ? "text-foreground" : "text-muted-foreground"}>{row.label}</span>
              </li>
            );
          })}
        </ul>
      )}

      {checks.telegram && checks.telegram.username && (
        <p className="mt-4 rounded-xl bg-card/60 px-3 py-2 text-[11px] text-muted-foreground neu-inset">
          Bot: @{checks.telegram.username}
        </p>
      )}
    </section>
  );
}