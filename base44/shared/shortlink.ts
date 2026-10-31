// Unlock ke do stage ki links + timers (admin panel se configure hoti hain)

// Background verify timer ka default — ad khulne ke baad server itne second tak unlock nahi karta
export const UNLOCK_MIN_SECONDS = 40;
// Front (screen par dikhne wala) timer ka default — user ko sirf itna hi dikhta hai
export const FRONT_VERIFY_SECONDS = 15;
// Ad link kholne ke baad itne second tak ad page par rukna hai
export const AD_PROMPT_SECONDS = 20;

export function parseLinks(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((l, i) => {
      if (typeof l === "string") {
        const idx = l.indexOf("::");
        const url = (idx === -1 ? l : l.slice(idx + 2)).trim();
        const label = idx === -1 ? "" : l.slice(0, idx).trim();
        return { label: label || `Sponsor link ${i + 1}`, url };
      }
      if (l && typeof l === "object") {
        return {
          label: String(l.label || `Sponsor link ${i + 1}`).trim(),
          url: String(l.url || "").trim(),
        };
      }
      return null;
    })
    .filter((l) => l && /^https?:\/\//i.test(l.url))
    .slice(0, 10);
}

export async function getShortlinkConfig(base44, settings) {
  let cfg = null;
  try {
    const page = await base44.asServiceRole.entities.ShortlinkConfig.filter({ singleton: true }, { limit: 1 });
    cfg = page.items[0] || null;
  } catch (e) {
    cfg = null;
  }

  let stage1 = parseLinks(cfg && cfg.stage1_links);
  let stage2 = parseLinks(cfg && cfg.stage2_links);

  // Purani single-list setting fallback: pehli link stage 1, dusri stage 2
  const legacy = parseLinks(settings && settings.ad_links);
  if (!stage1.length && !stage2.length && legacy.length) {
    stage1 = [legacy[0]];
    stage2 = [legacy[1] || legacy[0]];
  }

  const num = (v, fallback, min, max) =>
    (v == null || isNaN(Number(v)) ? fallback : Math.max(min, Math.min(max, Number(v))));

  // User ko sirf front timer dikhta hai; background timer server chupchap chalata hai
  const visible = num(cfg && cfg.visible_seconds, FRONT_VERIFY_SECONDS, 3, 300);
  const background = Math.max(visible, num(cfg && cfg.background_seconds, UNLOCK_MIN_SECONDS, 3, 900));

  return {
    stage1_links: stage1,
    stage2_links: stage2,
    // Background verify timer — isse pehle unlock kabhi nahi hota (user ko nahi dikhta)
    stage1_seconds: background,
    stage2_seconds: background,
    // Screen par dikhne wala timer
    stage1_visible: visible,
    stage2_visible: visible,
  };
}

// Front timer ka remaining — background seconds kabhi expose nahi hote
export function visibleRemaining(startedAt, visibleSeconds) {
  const total = Math.max(0, Number(visibleSeconds) || 0);
  if (!startedAt) return total;
  const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000);
  return Math.max(0, total - elapsed);
}

// Stage timer: ad kholne ke baad hi start hota hai
export function stageTimer(startedAt, seconds, fallbackStart) {
  const total = Math.max(0, Number(seconds) || 0);
  const start = startedAt || fallbackStart;
  if (!start) return { started: false, remaining: total };
  const elapsed = Math.floor((Date.now() - new Date(start).getTime()) / 1000);
  return { started: !!startedAt, remaining: Math.max(0, total - elapsed) };
}

export function clicksOf(value) {
  return Array.isArray(value) ? value.filter((i) => Number.isInteger(i)).slice(0, 50) : [];
}