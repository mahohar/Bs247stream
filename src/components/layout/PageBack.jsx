import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password", "/mfa"];

// Har page par ek working back button. Browser history me pichhla page ho to
// wapas wahi khulta hai, warna section ka home page.
export default function PageBack() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const hidden = pathname === "/" || AUTH_ROUTES.some((p) => pathname.startsWith(p));
  if (hidden) return null;

  const segments = pathname.split("/").filter(Boolean);
  const fallback = segments.length > 1 ? `/${segments[0]}` : "/";

  const goBack = () => {
    const idx = window.history.state?.idx;
    if (typeof idx === "number" && idx > 0) navigate(-1);
    else navigate(fallback);
  };

  return (
    <div className="page-back mx-auto w-full max-w-6xl px-4 pt-3 sm:px-6">
      <button
        type="button"
        onClick={goBack}
        aria-label="Go back to the previous page"
        className="inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3.5 py-2 text-xs font-semibold text-foreground/80 neu-soft backdrop-blur transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>
    </div>
  );
}