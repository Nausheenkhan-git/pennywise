import { addMonths, daysInMonth, monthOf } from './dates';

type Rule = { dayOfMonth: number; startMonth: string; lastAppliedMonth: string | null };

const MAX_CATCH_UP_MONTHS = 24;

/**
 * The expenses a recurring rule owes up to and including `today`, oldest first.
 * A month's charge is due once its day has been reached; short months clamp
 * the day (rules are limited to 1-28 so this rarely matters).
 */
export function dueOccurrences(rule: Rule, today: string): { month: string; date: string }[] {
  const out: { month: string; date: string }[] = [];
  const last = monthOf(today);
  let month = rule.lastAppliedMonth ? addMonths(rule.lastAppliedMonth, 1) : rule.startMonth;

  for (let i = 0; i < MAX_CATCH_UP_MONTHS && month <= last; i++) {
    const day = Math.min(rule.dayOfMonth, daysInMonth(month));
    const date = `${month}-${String(day).padStart(2, '0')}`;
    if (date > today) break;
    out.push({ month, date });
    month = addMonths(month, 1);
  }
  return out;
}
