// Small helpers around the xlsx library, shared by the student and result bulk imports.
import * as XLSX from 'xlsx';

export class ImportError extends Error {
  constructor(message, httpStatus = 400) { super(message); this.httpStatus = httpStatus; }
}

export const normHeader = (h) => String(h ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

// .xlsx files are zip files: they start with "PK". Rejects renamed text/csv/exe files early.
export const looksLikeXlsx = (buf) => Buffer.isBuffer(buf) && buf.length > 4 && buf[0] === 0x50 && buf[1] === 0x4b;

// Reads one sheet into [{ rowNumber, values: { canonicalKey: 'text' } }].
// `aliases` maps a normalized header to its canonical key. Blank rows are skipped.
export function readSheet(buffer, { sheetName, aliases, required }) {
  if (!looksLikeXlsx(buffer)) throw new ImportError('The file is not a valid .xlsx Excel file');
  let wb;
  try { wb = XLSX.read(buffer, { type: 'buffer' }); } catch { throw new ImportError('The Excel file could not be read'); }
  const name = wb.SheetNames.find((n) => n.toLowerCase() === sheetName.toLowerCase()) ?? wb.SheetNames[0];
  if (!name) throw new ImportError('The Excel file has no sheets');
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '', blankrows: true });

  const headerIdx = aoa.findIndex((r) => r.some((c) => String(c).trim() !== ''));
  if (headerIdx < 0) throw new ImportError('The sheet is empty');
  const keys = aoa[headerIdx].map((h) => aliases[normHeader(h)] ?? null);
  const missing = required.filter((k) => !keys.includes(k));
  if (missing.length) throw new ImportError(`Missing column(s): ${missing.join(', ')}. Use the template.`);

  const rows = [];
  for (let i = headerIdx + 1; i < aoa.length; i++) {
    const values = {};
    let any = false;
    keys.forEach((k, c) => {
      if (!k) return;
      const v = String(aoa[i][c] ?? '').trim();
      if (v) any = true;
      if (values[k] === undefined || v) values[k] = v;
    });
    if (any) rows.push({ rowNumber: i + 1, values });
  }
  return rows;
}

// sheets: [{ name, rows: [[...], [...]], widths?: [..] }]
export function buildWorkbook(sheets) {
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(s.rows);
    if (s.widths) ws['!cols'] = s.widths.map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(wb, ws, s.name);
  }
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}
