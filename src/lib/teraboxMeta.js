import { base44 } from "@/api/base44Client";

const CHUNK = 12;

const fallbackTitle = (link) => {
  try {
    const parts = new URL(link).pathname.split("/").filter(Boolean);
    return parts.length ? decodeURIComponent(parts[parts.length - 1]) : link;
  } catch {
    return link;
  }
};

export async function enrichRows(rows, onProgress) {
  const pending = rows.filter((row) => !row.title || !row.thumbnail_url);
  if (!pending.length) return rows;

  const found = {};
  for (let i = 0; i < pending.length; i += CHUNK) {
    const chunk = pending.slice(i, i + CHUNK);
    try {
      const res = await base44.functions.invoke("teraboxEnrich", {
        links: chunk.map((row) => row.link),
      });
      (res.data?.items || []).forEach((item) => {
        if (item?.link) found[item.link] = item;
      });
    } catch {
      // metadata na mile to link se hi aage badho
    }
    if (onProgress) onProgress(Math.min(pending.length, i + chunk.length), pending.length);
  }

  return rows.map((row) => {
    const meta = found[row.link] || {};
    return {
      ...row,
      title: row.title || meta.title || fallbackTitle(row.link),
      thumbnail_url: row.thumbnail_url || meta.thumbnail_url || "",
    };
  });
}