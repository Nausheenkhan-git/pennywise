import type { BudgetStatus } from './types';

export function budgetProgress(
  spent: number,
  amount: number,
  threshold: number,
): { percent: number; status: BudgetStatus } {
  const percent = amount > 0 ? (spent / amount) * 100 : 0;
  if (spent > amount) return { percent, status: 'over' };
  if (percent >= threshold) return { percent, status: 'warning' };
  return { percent, status: 'ok' };
}
