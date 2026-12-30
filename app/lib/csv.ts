import { isValidISODate } from './dates';

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, CRLF, BOM. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

/** Quotes a cell, and neutralises spreadsheet formulas (=, +, -, @) in exported data. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export type ImportRow = { date: string; description: string; amount: number; category: string };

export function parseExpenseCsv(text: string): { rows: ImportRow[]; errors: string[] } {
  const table = parseCsv(text);
  const errors: string[] = [];
  if (table.length < 2) return { rows: [], errors: ['The file needs a header row and at least one expense.'] };

  const header = table[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  const [iDate, iDesc, iAmount, iCat] = [col('date'), col('description'), col('amount'), col('category')];
  if (iDate < 0 || iDesc < 0 || iAmount < 0) {
    return { rows: [], errors: ['The header row must include date, description and amount columns.'] };
  }

  const rows: ImportRow[] = [];
  for (let i = 1; i < table.length; i++) {
    const line = i + 1;
    const cells = table[i];
    const date = (cells[iDate] ?? '').trim();
    const description = (cells[iDesc] ?? '').trim();
    const amount = Number((cells[iAmount] ?? '').replace(/[,\s]/g, ''));
    const category = iCat >= 0 ? (cells[iCat] ?? '').trim() : '';

    if (!isValidISODate(date)) errors.push(`Row ${line}: date must look like 2026-12-31`);
    else if (!description || description.length > 120) errors.push(`Row ${line}: description must be 1-120 characters`);
    else if (!Number.isFinite(amount) || amount < 0.01 || amount > 10_000_000)
      errors.push(`Row ${line}: amount must be a positive number`);
    else rows.push({ date, description, amount: Math.round(amount * 100) / 100, category });
  }
  return { rows, errors };
}
