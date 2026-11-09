import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Download, Share2, X, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const HIDE_KEY = "bs247_install_hidden";

// Android/Chrome: real install prompt | iPhone/iPad: manual "Add to Home Screen"
export default function InstallApp() {
  const { pathname } = useLocation();
  const [prompt, setPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [iosOpen, setIosOpen] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(HIDE_KEY) === "1") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    if (standalone) return;

    const ua = window.navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
    setIos(isIos);
    if (isIos) setVisible(true);

    const onPrompt = (e) => {
      e.preventDefault();
      setPrompt(e);
      setVisible(true);
    };
    const onInstalled = () => {
      setVisible(false);
      localStorage.setItem(HIDE_KEY, "1");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (prompt) {
      prompt.prompt();
      const choice = await prompt.userChoice.catch(() => null);
      if (choice?.outcome === "accepted") setVisible(false);
      setPrompt(null);
      return;
    }
    setIosOpen(true);
  };

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem(HIDE_KEY, "1");
  };

  // Unlock ke waqt user ka dhyaan ad steps par ho — wahan install pill nahi dikhta
  const hidden = pathname.startsWith("/unlock") || pathname.startsWith("/admin");

  return (
    <>
      {visible && !hidden && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 z-[90] flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-card/95 p-1 pl-3 shadow-lg backdrop-blur sm:bottom-4 sm:left-4 sm:translate-x-0">
          <button
            type="button"
            onClick={install}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary to-accent px-3.5 py-2 text-[11px] font-bold text-primary-foreground"
          >
            <Download className="h-3.5 w-3.5" /> Install bs247
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Hide install"
            className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground hover:bg-white/10 hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <Dialog open={iosOpen} onOpenChange={setIosOpen}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Smartphone className="h-4 w-4 text-primary" /> Install bs247 on iPhone / iPad
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Two steps in Safari — after that bs247 opens from your home screen like an app.
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-2 text-sm text-foreground/85">
            <li className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] font-bold">1</span>
              Tap <Share2 className="mx-1 inline h-3.5 w-3.5" /> Share in Safari's toolbar.
            </li>
            <li className="flex items-start gap-2">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/10 text-[11px] font-bold">2</span>
              Choose “Add to Home Screen”, then tap Add.
            </li>
          </ol>
          <p className="text-[11px] text-muted-foreground">
            {ios ? "Tip: use Safari — Chrome on iOS has no add-to-home option." : "Tip: on Chrome/Edge, tap Install in the address bar or use the button here."}
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}