import * as XLSX from "xlsx";
import { parseNakitRows } from "./csvImport.js";

export function isExcelImportFile(file) {
  if (!file?.name) return false;
  const n = file.name.toLowerCase();
  return n.endsWith(".xlsx") || n.endsWith(".xls") || n.endsWith(".xlsm");
}

/**
 * İlk çalışma sayfasını okur; CSV ile aynı sütun kuralları geçerlidir.
 * @param {File} file
 * @returns {Promise<{ payloads: object[], errors: string[] }>}
 */
export async function parseNakitExcelFile(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    return { payloads: [], errors: ["Excel dosyasında sayfa bulunamadı."] };
  }
  const sheet = wb.Sheets[sheetName];
  /* raw: false → Excel’de görünen metin (tarih dahil); saat dilimi / seri sayı kayması azalır */
  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    blankrows: false,
    raw: false,
  });
  if (!Array.isArray(rows) || rows.length === 0) {
    return { payloads: [], errors: ["İlk sayfa boş."] };
  }
  return parseNakitRows(rows);
}
