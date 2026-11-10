import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { REF_KEY, clearRefCode } from "@/lib/referralCode";

/**
 * Kisi bhi page par ?ref=CODE se aaye visitor ka code save karta hai,
 * phir login hone ke baad referral automatically join kar deta hai.
 */
export default function ReferralCapture() {
  const { user } = useAuth();

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const code = sp.get("ref");
    if (!code) return;
    localStorage.setItem(REF_KEY, code.trim().toUpperCase());
    sp.delete("ref");
    const next = sp.toString();
    window.history.replaceState(
      {},
      "",
      `${window.location.pathname}${next ? `?${next}` : ""}`
    );
  }, []);

  useEffect(() => {
    if (!user) return;
    const code = localStorage.getItem(REF_KEY);
    if (!code) return;
    base44.functions
      .invoke("referral", { action: "join", code })
      .then(() => clearRefCode())
      .catch(() => {});
  }, [user?.id]);

  return null;
}