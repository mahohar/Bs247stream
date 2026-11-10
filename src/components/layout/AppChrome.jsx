import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import TopBar from "@/components/layout/TopBar";
import SideMenu from "@/components/layout/SideMenu";
import MobileTabBar from "@/components/layout/MobileTabBar";
import { rememberTabPath } from "@/lib/tabStack";

export default function AppChrome() {
  const [open, setOpen] = useState(false);
  // Mobile par header chhupa rehta hai; footer ke Menu button se slide hota hai
  const [headerOpen, setHeaderOpen] = useState(false);
  const [botUsername, setBotUsername] = useState("");
  const { pathname } = useLocation();
  const authRoute = ["/login", "/register", "/forgot-password", "/reset-password", "/mfa"].some((p) =>
    pathname.startsWith(p)
  );

  // Har deep page yaad rakho taaki tab swap karne par wahi khule
  useEffect(() => {
    rememberTabPath(pathname);
    setHeaderOpen(false);
  }, [pathname]);

  useEffect(() => {
    base44.functions
      .invoke("siteInfo", {})
      .then((res) => { if (res?.data?.bot_username) setBotUsername(res.data.bot_username); })
      .catch(() => {});
  }, []);

  if (authRoute) return null;

  return (
    <>
      <TopBar visible={headerOpen} onMenu={() => setOpen(true)} botUsername={botUsername} />
      <SideMenu open={open} onClose={() => setOpen(false)} botUsername={botUsername} />
      <MobileTabBar onMenu={() => setHeaderOpen((v) => !v)} />
    </>
  );
}