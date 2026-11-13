import { base44 } from "@/api/base44Client";

// Browser identity client — koi email signup nahi.
// Server ek lamba random id deta hai, hum use localStorage me rakhte hain.
const KEY = "bs247_device_id";

let cached = null; // { device_id, credits }
let pending = null;

export function getStoredDeviceId() {
  try {
    return localStorage.getItem(KEY) || "";
  } catch (e) {
    return "";
  }
}

function store(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch (e) {
    // private mode me storage block ho to session ke liye memory me hi rakho
  }
}

export function cachedDeviceId() {
  return cached?.device_id || getStoredDeviceId();
}

export function cachedCredits() {
  return cached ? cached.credits : 0;
}

// Ek hi call ek saath — page ke kai components bula bhi lein to ek hi request jati hai
export async function ensureIdentity(force = false) {
  if (cached && !force) return cached;
  if (pending) return pending;
  pending = base44.functions
    .invoke("identity", { action: "resolve", device_id: getStoredDeviceId() })
    .then((res) => {
      const d = res.data || {};
      if (!d.device_id) throw new Error("identity_failed");
      store(d.device_id);
      cached = { device_id: d.device_id, credits: Number(d.credits) || 0 };
      return cached;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

export async function refreshCredits() {
  try {
    const identity = await ensureIdentity(true);
    return identity.credits;
  } catch (e) {
    return cachedCredits();
  }
}

export function setCachedCredits(credits) {
  if (cached) cached.credits = Math.max(0, Number(credits) || 0);
}

// Doosre browser/phone ka ID paste karke wahi account wapas (credits ke saath)
export async function restoreIdentity(rawId) {
  const clean = String(rawId || "").trim().toLowerCase();
  if (!/^[0-9a-f]{24,64}$/.test(clean)) throw new Error("invalid_id");
  const res = await base44.functions.invoke("identity", { action: "resolve", device_id: clean });
  const d = res.data || {};
  if (!d.device_id) throw new Error("invalid_id");
  store(d.device_id);
  cached = { device_id: d.device_id, credits: Number(d.credits) || 0 };
  return cached;
}