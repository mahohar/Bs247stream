import {
  House,
  Clapperboard,
  Film,
  Tv,
  MonitorPlay,
  Library,
  FolderSearch,
  PlayCircle,
  HardDriveDownload,
  Newspaper,
  CircleHelp,
  Fingerprint,
  ShieldCheck,
  ChartLine,
  Megaphone,
  Castle,
  Radio,
  Coins,
  Popcorn,
  Sparkles,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    title: "Discover",
    items: [
      { to: "/", label: "Home", icon: House },
      { to: "/tv", label: "Live TV", icon: Radio },
      { to: "/plex", label: "Plex hub", icon: Clapperboard },
      { to: "/cine", label: "Cine (search & play)", icon: Sparkles },
      { to: "/cinema", label: "Cinema HD", icon: Popcorn },
      { to: "/castle", label: "Castle", icon: Castle },
      { to: "/plex/movies", label: "Movies", icon: Film },
      { to: "/plex/series", label: "Series", icon: Tv },
      { to: "/plex/anime", label: "Anime", icon: MonitorPlay },
      { to: "/plex/otts", label: "OTT platforms", icon: Library },
    ],
  },
  {
    title: "Library",
    items: [
      { to: "/plex/library", label: "My library", icon: Library },
      { to: "/files", label: "File search", icon: FolderSearch },
      { to: "/stream", label: "Stream", icon: PlayCircle },
      { to: "/terabox", label: "TeraBox", icon: HardDriveDownload },
    ],
  },
  {
    title: "More",
    items: [
      { to: "/blog", label: "Blog", icon: Newspaper },
      { to: "/help", label: "Help", icon: CircleHelp },
    ],
  },
  {
    title: "Account",
    items: [
      { to: "/earn", label: "Earn credits", icon: Coins },
      { to: "/account", label: "My ID & credits", icon: Fingerprint },
    ],
  },
  {
    title: "Admin",
    adminOnly: true,
    items: [
      { to: "/admin", label: "Control panel", icon: ShieldCheck },
      { to: "/analytics", label: "Analytics", icon: ChartLine },
      { to: "/ad-settings", label: "Ads & banners", icon: Megaphone },
    ],
  },
];

export const TAB_LINKS = [
  { to: "/", label: "Home", icon: House },
  { to: "/plex", label: "Plex", icon: Clapperboard },
  { to: "/files", label: "Files", icon: FolderSearch, primary: true },
  { to: "/stream", label: "Stream", icon: PlayCircle },
];