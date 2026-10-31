const FIELDS = ["title", "link", "thumbnail_url", "size"];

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

export function parseCsvText(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return [];
  const delimiter = lines[0].includes("\t") && !lines[0].includes(",") ? "\t" : ",";
  const header = splitCsvLine(lines[0], delimiter).map((cell) => cell.toLowerCase());
  const hasHeader = header.some((cell) => cell === "title" || cell === "link" || cell === "url" || cell === "name");
  const columns = hasHeader ? header : FIELDS;
  return (hasHeader ? lines.slice(1) : lines).map((line) => {
    const cells = splitCsvLine(line, delimiter);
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
        const name = ALIASES[key.toLowerCase().trim()] || key.toLowerCase().trim();
        mapped[name] = value;
      });
      return {
        title: String(mapped.title || "").trim(),
        link: String(mapped.link || "").trim(),
        thumbnail_url: String(mapped.thumbnail_url || "").trim(),
        size: String(mapped.size || "").trim(),
      };
    })
    .filter((row) => row.title && /^https?:\/\//i.test(row.link));
}

export function parseTeraBoxFile(text, fileName = "") {
  const trimmed = text.trim();
  const looksJson = /\.json$/i.test(fileName) || trimmed.startsWith("[") || trimmed.startsWith("{");
  if (looksJson) return normalizeRows(readItems(JSON.parse(text)));
  return normalizeRows(parseCsvText(text));
}