/**
 * Nakit olayları CSV içe aktarma — başlık satırı (Türkçe/İngilizce) veya
 * sütun sırası: başlık, tutar, tip, kategori, tarih, durum, tekrarlama, güven
 */

const POSITIONAL_FIELDS = [
  "baslik",
  "tutar",
  "tip",
  "kategori",
  "tarih",
  "durum",
  "tekrarlama",
  "guven",
];

const FIELD_ALIASES = {
  baslik: ["baslik", "title", "aciklama", "description", "etiket"],
  tutar: ["tutar", "amount", "miktar", "para", "tl", "tutartl"],
  tip: ["tip", "type", "yon", "islemtipi", "giriscikis"],
  kategori: ["kategori", "category", "kat"],
  tarih: ["tarih", "date", "gun"],
  durum: ["durum", "status", "state"],
  tekrarlama: ["tekrarlama", "tekrar", "period"],
  guven: ["guven", "confidence", "eminlik"],
};

const KATEGORILER = new Set(["Kira", "Maaş", "Tedarikçi", "Satış", "Fatura", "Diğer"]);
const DURUMLAR = new Set(["Kesin", "Beklenen", "Gecikmiş"]);
const TEKRARLAMA = new Set(["Yok", "Aylık", "Haftalık"]);
const GUVEN = new Set(["Yüksek", "Orta", "Düşük"]);

function stripBOM(s) {
  const t = String(s);
  return t.charCodeAt(0) === 0xfeff ? t.slice(1) : t;
}

function normalizeHeaderKey(s) {
  return stripBOM(String(s))
    .trim()
    .replace(/[₺€$]/g, "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]/g, "");
}

const aliasToField = new Map();
for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
  aliasToField.set(normalizeHeaderKey(field), field);
  for (const a of aliases) {
    aliasToField.set(normalizeHeaderKey(a), field);
  }
}

function mapHeaderToField(headerCell) {
  return aliasToField.get(normalizeHeaderKey(headerCell)) || null;
}

function detectDelimiter(line) {
  const comma = (line.match(/,/g) || []).length;
  const semi = (line.match(/;/g) || []).length;
  return semi > comma ? ";" : ",";
}

/** CSV satırını ayırır; çift tırnak ve "" kaçışını destekler */
function splitCsvLine(line, delimiter) {
  const fields = [];
  let field = "";
  let i = 0;
  let inQuotes = false;
  while (i < line.length) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === delimiter) {
      fields.push(field.trim());
      field = "";
      i++;
      continue;
    }
    field += c;
    i++;
  }
  fields.push(field.trim());
  return fields;
}

function rowLooksLikeHeader(cells) {
  const fields = cells.map((c) => mapHeaderToField(c)).filter(Boolean);
  if (fields.length < 2) return false;
  const set = new Set(fields);
  let score = 0;
  if (set.has("baslik")) score++;
  if (set.has("tutar")) score++;
  if (set.has("tarih")) score++;
  return score >= 2;
}

function colMapFromHeaders(headers) {
  const m = {};
  headers.forEach((h, i) => {
    const f = mapHeaderToField(h);
    if (f && m[f] === undefined) m[f] = i;
  });
  return m;
}

function colMapPositional(cellCount) {
  const m = {};
  POSITIONAL_FIELDS.forEach((f, i) => {
    if (i < cellCount) m[f] = i;
  });
  return m;
}

function getCell(cells, field, colMap) {
  const idx = colMap[field];
  if (idx === undefined) return "";
  return cells[idx] ?? "";
}

function parseTutar(raw) {
  if (raw == null || raw === "") return NaN;
  let s = String(raw).trim().replace(/\s/g, "").replace(/₺/g, "").replace(/TRY/gi, "");
  if (!s) return NaN;

  if (s.includes(",") && s.includes(".")) {
    s =
      s.lastIndexOf(",") > s.lastIndexOf(".")
        ? s.replace(/\./g, "").replace(",", ".")
        : s.replace(/,/g, "");
  } else if (s.includes(",")) {
    const p = s.split(",");
    if (p.length === 2 && p[1].length <= 2) s = p[0].replace(/\./g, "") + "." + p[1];
    else s = s.replace(/,/g, "");
  } else if (s.includes(".")) {
    const p = s.split(".");
    if (
      p.length === 2 &&
      p[1].length === 3 &&
      /^\d+$/.test(p[0]) &&
      /^\d+$/.test(p[1])
    ) {
      s = p[0] + p[1];
    }
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
}

function parseTarihToYMD(raw) {
  let s = String(raw ?? "").trim();
  if (!s) return "";
  if (s.includes("T") && /^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  s = s.split(/\s+/)[0];
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (m) {
    const d = m[1].padStart(2, "0");
    const mo = m[2].padStart(2, "0");
    const y = m[3];
    return `${y}-${mo}-${d}`;
  }
  const excel = s.match(/^(\d{4})[./](\d{1,2})[./](\d{1,2})$/);
  if (excel) {
    const y = excel[1];
    const mo = excel[2].padStart(2, "0");
    const d = excel[3].padStart(2, "0");
    return `${y}-${mo}-${d}`;
  }
  return "";
}

function normalizeTip(raw) {
  const s = String(raw || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  if (!s) return "giris";
  if (
    ["giris", "gelir", "in", "income", "+", "1", "g", "gir", "entry"].includes(s)
  )
    return "giris";
  if (
    ["cikis", "gider", "out", "expense", "-", "2", "c", "cik", "exit"].includes(s)
  )
    return "cikis";
  return "giris";
}

function normalizeKategori(raw) {
  const v = String(raw || "").trim();
  if (KATEGORILER.has(v)) return v;
  return "Diğer";
}

function normalizeDurum(raw) {
  const v = String(raw || "").trim();
  if (DURUMLAR.has(v)) return v;
  return "Kesin";
}

function normalizeTekrarlama(raw) {
  const v = String(raw || "").trim();
  if (TEKRARLAMA.has(v)) return v;
  return "Yok";
}

function normalizeGuven(raw) {
  const v = String(raw || "").trim();
  if (GUVEN.has(v)) return v;
  return "Yüksek";
}

/** Excel seri numarası → takvim günü (SheetJS / Excel ile uyumlu UTC günü) */
function excelSerialToYMD(serial) {
  const n = Math.floor(Number(serial));
  if (!Number.isFinite(n) || n < 1 || n > 2958465) return "";
  const utcDays = n - 25569;
  const d = new Date(utcDays * 86400000);
  const y = d.getUTCFullYear();
  if (y < 1950 || y > 2100) return "";
  return `${y}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function trimLeadingEmptyColumns(rows) {
  if (!rows.length) return rows;
  const width = Math.max(0, ...rows.map((r) => r.length));
  let start = 0;
  while (start < width) {
    const allEmpty = rows.every((r) => {
      const v = r[start];
      return v == null || String(v).trim() === "";
    });
    if (!allEmpty) break;
    start++;
  }
  if (start === 0) return rows;
  return rows.map((r) => r.slice(start));
}

function cellToDisplayString(val) {
  if (val == null || val === "") return "";
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return "";
    const serial = Math.round(val.getTime() / 86400000) + 25569;
    return excelSerialToYMD(serial);
  }
  if (typeof val === "number" && Number.isFinite(val)) return String(val);
  return String(val).trim();
}

function normalizeImportRow(row) {
  const arr = Array.isArray(row) ? row : [];
  return arr.map(cellToDisplayString);
}

function buildPayloadFromRow(cells, colMap) {
  const baslik = String(getCell(cells, "baslik", colMap) || "").trim();
  const tutarRaw = getCell(cells, "tutar", colMap);
  const tutar = parseTutar(tutarRaw);
  const tarihRaw = getCell(cells, "tarih", colMap);
  let tarih = parseTarihToYMD(tarihRaw);
  if (!tarih && tarihRaw !== "" && tarihRaw != null) {
    const n = parseFloat(String(tarihRaw).replace(",", "."));
    if (Number.isFinite(n) && n >= 30000 && n <= 65000) tarih = excelSerialToYMD(n);
  }

  if (!baslik && !tutarRaw && !tarihRaw) return { skip: true };
  if (!baslik)
    return { error: "Başlık boş olamaz." };
  if (!Number.isFinite(tutar) || tutar < 0)
    return { error: `Geçersiz tutar: "${tutarRaw}".` };
  if (!tarih)
    return { error: `Geçersiz tarih: "${tarihRaw}" (YYYY-MM-DD veya GG.AA.YYYY).` };

  const payload = {
    baslik,
    tutar,
    tip: normalizeTip(getCell(cells, "tip", colMap)),
    kategori: normalizeKategori(getCell(cells, "kategori", colMap)),
    tarih,
    durum: normalizeDurum(getCell(cells, "durum", colMap)),
    tekrarlama: normalizeTekrarlama(getCell(cells, "tekrarlama", colMap)),
    guven: normalizeGuven(getCell(cells, "guven", colMap)),
  };
  return { payload };
}

/**
 * 2D dizi (Excel sheet_to_json header:1 veya CSV satırları) → aynı kurallarla parse.
 * @param {unknown[][]} rawRows
 * @returns {{ payloads: object[], errors: string[] }}
 */
export function parseNakitRows(rawRows) {
  let rows = (rawRows || [])
    .map(normalizeImportRow)
    .filter((r) => r.some((c) => c !== ""));

  if (!rows.length) return { payloads: [], errors: ["Dosya boş."] };

  rows = trimLeadingEmptyColumns(rows);
  if (!rows.length) return { payloads: [], errors: ["Dosya boş."] };

  const firstCells = rows[0];
  const isHeader = rowLooksLikeHeader(firstCells);

  let colMap;
  let dataStart;

  if (isHeader) {
    colMap = colMapFromHeaders(firstCells);
    dataStart = 1;
    if (
      colMap.baslik === undefined ||
      colMap.tutar === undefined ||
      colMap.tarih === undefined
    ) {
      return {
        payloads: [],
        errors: [
          "Başlık satırında zorunlu sütunlar yok: Başlık (veya Açıklama), Tutar, Tarih.",
        ],
      };
    }
  } else {
    colMap = colMapPositional(firstCells.length);
    dataStart = 0;
    if (colMap.baslik === undefined || colMap.tutar === undefined || colMap.tarih === undefined) {
      return {
        payloads: [],
        errors: [
          "En az 3 sütun gerekli: başlık, tutar, tarih (başlık satırı yoksa sırayla).",
        ],
      };
    }
  }

  const payloads = [];
  const errors = [];

  for (let li = dataStart; li < rows.length; li++) {
    const cells = rows[li];
    const r = buildPayloadFromRow(cells, colMap);
    if (r.skip) continue;
    if (r.error) errors.push(`Satır ${li + 1}: ${r.error}`);
    else payloads.push(r.payload);
  }

  return { payloads, errors };
}

/**
 * @returns {{ payloads: object[], errors: string[] }}
 */
export function parseNakitCsv(text) {
  const raw = stripBOM(text);
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);

  if (!lines.length) return { payloads: [], errors: ["Dosya boş."] };

  const delim = detectDelimiter(lines[0]);
  const rows = lines.map((line) => splitCsvLine(line, delim));
  return parseNakitRows(rows);
}
