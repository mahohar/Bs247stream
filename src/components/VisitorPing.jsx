import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";

const KEY = "tf_browser_id";
// Har 60s par heartbeat — isse "live now" count sahi rehta hai
const HEARTBEAT_MS = 60 * 1000;

function browserId() {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID ? crypto.randomUUID() : `b${Date.now()}${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

// Unique browser ping + heartbeat — ek browser ka ek din me ek record
export default function VisitorPing() {
  const location = useLocation();

  useEffect(() => {
    const id = browserId();
    if (!id) return undefined;
    const ping = () =>
      base44.functions
        .invoke("siteAnalytics", { action: "track", browser_id: id, path: window.location.pathname })
        .catch(() => {});
    ping();
    const timer = setInterval(ping, HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [location.pathname]);

  return null;
}