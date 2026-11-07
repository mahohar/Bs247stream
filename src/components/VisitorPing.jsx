import { useEffect } from "react";
import { base44 } from "@/api/base44Client";

const KEY = "tf_browser_id";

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

// Unique browser ping — ek browser ka record, admin analytics me count hota hai
export default function VisitorPing() {
  useEffect(() => {
    const id = browserId();
    if (!id) return;
    const path = window.location.pathname;
    base44.functions.invoke("siteAnalytics", { action: "track", browser_id: id, path }).catch(() => {});
  }, []);

  return null;
}