import { base44 } from "@/api/base44Client";

const CHUNK = 18;
const PARALLEL = 4;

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
  const chunks = [];
  for (let i = 0; i < pending.length; i += CHUNK) chunks.push(pending.slice(i, i + CHUNK));

  let done = 0;
  let next = 0;

  const worker = async () => {
    while (next < chunks.length) {
      const chunk = chunks[next];
      next += 1;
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
      done += chunk.length;
      if (onProgress) onProgress(Math.min(done, pending.length), pending.length);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(PARALLEL, chunks.length) }, () => worker())
  );

  return rows.map((row) => {
    const meta = found[row.link] || {};
    return {
      ...row,
      title: row.title || meta.title || fallbackTitle(row.link),
      thumbnail_url: row.thumbnail_url || meta.thumbnail_url || "",
    };
  });
}