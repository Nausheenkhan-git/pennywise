import { describe, expect, it } from 'vitest';
import { csvCell, parseCsv, parseExpenseCsv, toCsv } from '@/app/lib/csv';

describe('csv', () => {
  it('parses quotes, commas, escaped quotes, CRLF and BOM', () => {
    const rows = parseCsv('\uFEFFa,b\r\n"x, y","say ""hi"""\r\n');
    expect(rows).toEqual([['a', 'b'], ['x, y', 'say "hi"']]);
  });

  it('neutralises spreadsheet formulas on export', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell('plain')).toBe('plain');
    expect(toCsv([['a', 'b,c']])).toBe('a,"b,c"\r\n');
  });

  it('imports valid rows and reports bad ones by line number', () => {
    const csv = [
      'Date,Description,Amount,Category',
      '2026-12-01,Coffee,"1,250.50",Food',
      '2026-13-01,Bad date,5,Food',
      '2026-12-02,Free thing,0,Food',
      '2026-12-03,Bus,4,',
    ].join('\n');
    const { rows, errors } = parseExpenseCsv(csv);
    expect(rows).toEqual([
      { date: '2026-12-01', description: 'Coffee', amount: 1250.5, category: 'Food' },
      { date: '2026-12-03', description: 'Bus', amount: 4, category: '' },
    ]);
    expect(errors).toEqual([
      'Row 3: date must look like 2026-12-31',
      'Row 4: amount must be a positive number',
    ]);
  });

  it('rejects files without the required columns', () => {
    expect(parseExpenseCsv('foo,bar\n1,2').errors[0]).toMatch(/header row/);
    expect(parseExpenseCsv('date,description,amount').errors[0]).toMatch(/at least one/);
  });
});
