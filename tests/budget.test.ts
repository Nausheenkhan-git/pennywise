import { describe, expect, it } from 'vitest';
import { budgetProgress } from '@/app/lib/budget';

describe('budgetProgress', () => {
  it('is ok below the threshold', () => {
    expect(budgetProgress(50, 100, 80).status).toBe('ok');
  });
  it('warns at the threshold, including exactly on it', () => {
    expect(budgetProgress(80, 100, 80).status).toBe('warning');
    expect(budgetProgress(100, 100, 80).status).toBe('warning');
  });
  it('is over only when spending exceeds the budget', () => {
    expect(budgetProgress(100.01, 100, 80).status).toBe('over');
  });
  it('honours a custom threshold', () => {
    expect(budgetProgress(85, 100, 90).status).toBe('ok');
  });
});
