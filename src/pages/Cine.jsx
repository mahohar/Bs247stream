import { Film } from "lucide-react";
import CineSourceBrowser from "@/components/cine/CineSourceBrowser";
import SiteFooter from "@/components/SiteFooter";
import Seo from "@/components/Seo";

export default function Cine() {
  return (
    <div className="min-h-screen text-foreground">
      <Seo title="Cine: Original Catalog and Files" description="Browse the original MovieLinkBD catalog, select a file quality or episode, and play or download from that file's original hosts." path="/cine" />
      <div className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6">
        <header className="flex items-center justify-between gap-3 py-4">
          <div><h1 className="text-lg font-semibold">Cine</h1><p className="text-xs text-muted-foreground">MovieLinkBD catalog · original files · play and download</p></div>
          <Film className="h-5 w-5 shrink-0 text-primary" />
        </header>
        <CineSourceBrowser />
      </div>
      <SiteFooter />
    </div>
  );
}