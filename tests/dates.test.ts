import { describe, expect, it } from 'vitest';
import {
  addDays, addMonths, daysInMonth, daysLeftInMonth, fromDbDate, isValidISODate,
  isValidMonth, monthRange, toDbDate, toLocalISODate,
} from '@/app/lib/dates';

describe('dates', () => {
  it('formats a local date without UTC shifting', () => {
    // Local midnight on the 1st must stay the 1st (the old toISOString() code returned the 30th in UTC+3).
    expect(toLocalISODate(new Date(2026, 11, 1))).toBe('2026-12-01');
    expect(toLocalISODate(new Date(2026, 11, 13, 0, 30))).toBe('2026-12-13');
  });

  it('validates real calendar dates only', () => {
    expect(isValidISODate('2026-02-28')).toBe(true);
    expect(isValidISODate('2026-02-30')).toBe(false);
    expect(isValidISODate('2026-2-3')).toBe(false);
    expect(isValidISODate('not a date')).toBe(false);
    expect(isValidMonth('2026-12')).toBe(true);
    expect(isValidMonth('2026-13')).toBe(false);
  });

  it('does month and day arithmetic across year ends and leap years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(daysInMonth('2028-02')).toBe(29);
    expect(daysInMonth('2027-02')).toBe(28);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(monthRange('2026-12')).toEqual({ start: '2026-12-01', end: '2027-01-01' });
  });

  it('counts days left including today', () => {
    expect(daysLeftInMonth('2026-12-31')).toBe(1);
    expect(daysLeftInMonth('2026-12-01')).toBe(31);
  });

  it('round-trips through the database date representation', () => {
    expect(fromDbDate(toDbDate('2026-12-01'))).toBe('2026-12-01');
  });
});
