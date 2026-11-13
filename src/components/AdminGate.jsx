import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";

// Admin panel sirf owner ke liye — baaki sabko 404 dikhta hai (koi hint nahi).
export default function AdminGate({ children }) {
  const [state, setState] = useState("checking");

  useEffect(() => {
    let alive = true;
    (async () => {
      let user = null;
      try {
        user = await base44.auth.me();
      } catch {
        user = null;
      }
      if (!alive) return;
      if (!user || user.role !== "admin") {
        setState("denied");
        return;
      }
      try {
        const page = await base44.entities.BotSettings.filter({ singleton: true }, { limit: 1 });
        const owner = String(page.items?.[0]?.owner_email || "").toLowerCase().trim();
        if (owner && String(user.email || "").toLowerCase().trim() !== owner) {
          setState("denied");
          return;
        }
      } catch {
        // Settings padhne na mile to role check hi kaafi hai
      }
      if (alive) setState("ok");
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (state === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-secondary border-t-primary" />
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-center">
        <div>
          <p className="text-6xl font-light text-muted/60">404</p>
          <p className="mt-3 text-sm text-muted-foreground">This page could not be found.</p>
          {/* Admin panel sirf sign-in ke baad khulta hai — anonymous visitor ke liye 404 hi rehta hai */}
          <Link
            to="/login?returnTo=%2Fadmin"
            className="mt-6 inline-flex rounded-full bg-card px-4 py-2 text-xs font-semibold text-foreground/70 neu-soft transition-colors hover:text-primary"
          >
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return children;
}