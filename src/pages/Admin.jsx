import { useState } from "react";
import { Link } from "react-router-dom";
import { Settings2, SlidersHorizontal, BarChart3, Megaphone, Upload, Send, Copy, TrendingUp, Database, FileText, Radio, FileJson, Link2, Server, ListVideo, Coins, Activity, Rocket, KeyRound } from "lucide-react";
import AdminSetup from "@/components/admin/AdminSetup";
import AdminSettingsTab from "@/components/admin/AdminSettingsTab";
import AdminStats from "@/components/admin/AdminStats";
import AdminBroadcast from "@/components/admin/AdminBroadcast";
import AdminImport from "@/components/admin/AdminImport";
import AdminForward from "@/components/admin/AdminForward";
import AdminClones from "@/components/admin/AdminClones";
import AdminInsights from "@/components/admin/AdminInsights";
import AdminIndexTools from "@/components/admin/AdminIndexTools";
import AdminImportFiles from "@/components/admin/AdminImportFiles";
import AdminChatExport from "@/components/admin/AdminChatExport";
import AdminBridge from "@/components/admin/AdminBridge";
import AdminShortener from "@/components/admin/AdminShortener";
import AdminTeraBoxApis from "@/components/admin/AdminTeraBoxApis";
import AdminGate from "@/components/AdminGate";
import AdminPlaylist from "@/components/admin/AdminPlaylist";
import AdminEarn from "@/components/admin/AdminEarn";
import AdminTracking from "@/components/admin/AdminTracking";
import AdminDeploy from "@/components/admin/AdminDeploy";
import AdminSecrets from "@/components/admin/AdminSecrets";

const TABS = [
  { id: "setup", label: "Setup", icon: Settings2 },
  { id: "earn", label: "Earn Credits", icon: Coins },
  { id: "shortener", label: "Shortener", icon: Link2 },
  { id: "settings", label: "Settings", icon: SlidersHorizontal },
  { id: "stats", label: "Stats", icon: BarChart3 },
  { id: "tracking", label: "Tracking", icon: Activity },
  { id: "deploy", label: "Deployment", icon: Rocket },
  { id: "apikeys", label: "API Keys", icon: KeyRound },
  { id: "insights", label: "Insights", icon: TrendingUp },
  { id: "bridge", label: "Bridge", icon: Radio },
  { id: "index", label: "Index Tools", icon: Database },
  { id: "importfiles", label: "Import Files", icon: FileText },
  { id: "playlist", label: "Playlist", icon: ListVideo },
  { id: "chatexport", label: "Chat Export", icon: FileJson },
  { id: "apis", label: "TeraBox APIs", icon: Server },
  { id: "broadcast", label: "Broadcast", icon: Megaphone },
  { id: "import", label: "Telethon Script", icon: Upload },
  { id: "forward", label: "Forward All", icon: Send },
  { id: "clones", label: "Clones", icon: Copy },
];

export default function Admin() {
  const [tab, setTab] = useState("setup");

  return (
    <AdminGate>
    <div className="min-h-screen text-foreground">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[30rem] h-[30rem] bg-primary/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 -right-40 w-[26rem] h-[26rem] bg-accent/10 rounded-full blur-[120px]" />
      </div>

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex items-center justify-between mb-6 sm:mb-9">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Admin <span className="neon-gradient-text">Panel</span></h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">Bot control center — setup, monetization, stats</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1.5 rounded-full bg-card/70 px-3 py-2 text-xs text-muted-foreground neu-soft transition-colors hover:text-primary"
            >
              <BarChart3 className="w-3.5 h-3.5" /> Analytics
            </Link>
            <Link
              to="/ad-settings"
              className="inline-flex items-center gap-1.5 rounded-full bg-card/70 px-3 py-2 text-xs text-muted-foreground neu-soft transition-colors hover:text-accent"
            >
              <Megaphone className="w-3.5 h-3.5" /> Ads
            </Link>
          </div>
        </div>

        <div className="-mx-4 sm:mx-0 px-4 sm:px-0 flex gap-2 mb-6 sm:mb-8 overflow-x-auto pb-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 sm:gap-2 whitespace-nowrap text-xs sm:text-sm rounded-full px-3.5 sm:px-5 py-2 sm:py-2.5 transition-all ${
                tab === t.id
                  ? "bg-primary/[0.12] text-primary neu-inset ring-1 ring-primary/40"
                  : "bg-card/70 text-muted-foreground neu-soft hover:text-foreground"
              }`}
            >
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>

        {tab === "setup" && <AdminSetup />}
        {tab === "earn" && <AdminEarn />}
        {tab === "shortener" && <AdminShortener />}
        {tab === "settings" && <AdminSettingsTab />}
        {tab === "stats" && <AdminStats />}
        {tab === "tracking" && <AdminTracking />}
        {tab === "deploy" && <AdminDeploy />}
        {tab === "apikeys" && <AdminSecrets />}
        {tab === "insights" && <AdminInsights />}
        {tab === "bridge" && <AdminBridge />}
        {tab === "index" && <AdminIndexTools />}
        {tab === "importfiles" && <AdminImportFiles />}
        {tab === "playlist" && <AdminPlaylist />}
        {tab === "chatexport" && <AdminChatExport />}
        {tab === "apis" && <AdminTeraBoxApis />}
        {tab === "broadcast" && <AdminBroadcast />}
        {tab === "import" && <AdminImport />}
        {tab === "forward" && <AdminForward />}
        {tab === "clones" && <AdminClones />}
      </div>
    </div>
    </AdminGate>
  );
}