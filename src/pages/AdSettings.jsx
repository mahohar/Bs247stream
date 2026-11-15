import { Link } from "react-router-dom";
import { Megaphone, ArrowLeft } from "lucide-react";
import AdminGate from "@/components/AdminGate";
import BannerManager from "@/components/ads/BannerManager";

export default function AdSettings() {
  return (
    <AdminGate>
      <div className="min-h-screen bg-background text-foreground">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-sky-500/10 blur-[120px]" />
          <div className="absolute top-1/2 -right-40 h-[26rem] w-[26rem] rounded-full bg-indigo-600/10 blur-[120px]" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition-colors hover:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Admin panel
          </Link>
          <h1 className="mt-2 inline-flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <Megaphone className="h-5 w-5 text-sky-400" /> Ad management
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Paste Adsterra ad codes or upload banners, then switch each placement on or off. Uploaded images are
            stored publicly — anyone with the link can open them.
          </p>

          <div className="mt-6"><BannerManager /></div>
        </div>
      </div>
    </AdminGate>
  );
}