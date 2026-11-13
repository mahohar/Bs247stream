import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";

const GTM_RE = /GTM-[A-Z0-9]{4,12}/i;
let injectedId = "";

// Admin panel me set kiya gaya Google Tag Manager container site par load karta hai.
// Container ID sirf siteInfo function se aata hai (public, safe value).
export default function GoogleTracking() {
  const location = useLocation();
  const ready = useRef(false);

  useEffect(() => {
    let alive = true;
    base44.functions
      .invoke("siteInfo", {})
      .then((res) => {
        const data = res?.data || {};
        if (!alive || !data.tracking_enabled) return;
        const match = String(data.gtm_id || "").match(GTM_RE);
        if (!match) return;
        const id = match[0].toUpperCase();
        if (injectedId !== id) {
          injectedId = id;
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
          const script = document.createElement("script");
          script.async = true;
          script.src = `https://www.googletagmanager.com/gtm.js?id=${id}`;
          document.head.appendChild(script);
        }
        ready.current = true;
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // SPA me page change par bhi GTM ko page_view milta rahe
  useEffect(() => {
    if (!ready.current || !window.dataLayer) return;
    window.dataLayer.push({
      event: "page_view",
      page_path: location.pathname + location.search,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [location.pathname, location.search]);

  return null;
}