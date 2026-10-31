const FIELDS = ["title", "link", "thumbnail_url", "size"];
const LINK_RE = /https?:\/\/[^\s,;"'<>]+/i;

const ALIASES = {
  name: "title",
  file_name: "title",
  filename: "title",
  url: "link",
  terabox_link: "link",
  terabox_url: "link",
  thumbnail: "thumbnail_url",
  thumb: "thumbnail_url",
  poster: "thumbnail_url",
  image: "thumbnail_url",
  img: "thumbnail_url",
  file_size: "size",
};

function splitCsvLine(line, delimiter) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === delimiter && !quoted) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((cell) => cell.trim());
}

function columnsFor(cells) {
  if (cells.length <= 1) return ["link"];
  if (cells.length === 2) return ["title", "link"];
  if (cells.length === 3) return ["title", "link", "thumbnail_url"];
  return FIELDS;
}

export function parseCsvText(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  const delimiter = lines[0].includes("\t") && !lines[0].includes(",") ? "\t" : ",";
  const header = splitCsvLine(lines[0], delimiter).map((cell) => cell.toLowerCase());
  const hasHeader = header.some((cell) => cell === "title" || cell === "link" || cell === "url" || cell === "name");
  return (hasHeader ? lines.slice(1) : lines).map((line) => {
    const cells = splitCsvLine(line, delimiter);
    const columns = hasHeader ? header : columnsFor(cells);
    const row = {};
    columns.forEach((column, index) => {
      row[column] = cells[index];
    });
    return row;
  });
}

export function readItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.files)) return data.files;
  return [];
}

export function normalizeRows(rows) {
  return rows
    .map((row) => {
      const mapped = {};
      Object.entries(row || {}).forEach(([key, value]) => {
        const name = ALIASES[String(key).toLowerCase().trim()] || String(key).toLowerCase().trim();
        mapped[name] = value == null ? "" : String(value).trim();
      });

      let link = mapped.link || "";
      if (!/^https?:\/\//i.test(link)) {
        const found = Object.values(mapped)
          .map((value) => String(value || "").match(LINK_RE))
          .find(Boolean);
        link = found ? found[0] : "";
      }

      const rawTitle = mapped.title || "";
      const title = rawTitle && !LINK_RE.test(rawTitle) ? rawTitle : "";

      return {
        title,
        link,
        thumbnail_url: /^https?:\/\//i.test(mapped.thumbnail_url) ? mapped.thumbnail_url : "",
        size: mapped.size || "",
      };
    })
    .filter((row) => /^https?:\/\//i.test(row.link));
}

export function parseTeraBoxFile(text, fileName = "") {
  const trimmed = text.trim();
  const looksJson = /\.json$/i.test(fileName) || trimmed.startsWith("[") || trimmed.startsWith("{");
  if (looksJson) return normalizeRows(readItems(JSON.parse(text)));
  return normalizeRows(parseCsvText(text));
}