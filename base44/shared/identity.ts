// Browser identity — koi email signup nahi.
// Har browser ko ek lamba random id milta hai (localStorage me), aur server par
// usi id ka ek record rehta hai jisme credits hote hain. Ye id hi "account" hai.

export const DEVICE_RE = /^[0-9a-f]{24,64}$/;

export function cleanDeviceId(value: unknown) {
  const text = String(value || '').trim().toLowerCase();
  return DEVICE_RE.test(text) ? text : '';
}

// 24 random bytes = 192-bit opaque id (guess karna practically impossible)
export function newDeviceId() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function findDevice(base44: any, rawId: unknown) {
  const id = cleanDeviceId(rawId);
  if (!id) return null;
  const page = await base44.asServiceRole.entities.DeviceUser.filter({ device_id: id }, { limit: 1 });
  return (page.items || [])[0] || null;
}

export async function ensureDevice(base44: any, rawId: unknown) {
  const id = cleanDeviceId(rawId) || newDeviceId();
  const found = await findDevice(base44, id);
  if (found) {
    // last_seen best-effort — fail ho to flow na ruke
    base44.asServiceRole.entities.DeviceUser
      .update(found.id, { last_seen: new Date().toISOString() })
      .catch(() => {});
    return found;
  }
  return base44.asServiceRole.entities.DeviceUser.create({
    device_id: id,
    credits: 0,
    total_earned: 0,
    last_seen: new Date().toISOString(),
  });
}

export async function addCredits(base44: any, device: any, amount: number) {
  const add = Math.max(0, Math.min(100, Number(amount) || 0));
  const balance = (Number(device.credits) || 0) + add;
  await base44.asServiceRole.entities.DeviceUser.update(device.id, {
    credits: balance,
    total_earned: (Number(device.total_earned) || 0) + add,
  });
  return balance;
}

export async function spendCredit(base44: any, device: any, amount = 1) {
  const have = Number(device.credits) || 0;
  const cost = Math.max(1, Number(amount) || 1);
  if (have < cost) return { ok: false, balance: have };
  const balance = have - cost;
  await base44.asServiceRole.entities.DeviceUser.update(device.id, { credits: balance });
  return { ok: true, balance };
}