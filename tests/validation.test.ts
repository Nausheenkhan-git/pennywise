import { describe, expect, it } from 'vitest';
import { budgetInput, expenseInput, expenseQuery, registerSchema, recurringInput } from '@/app/lib/validation';

describe('expenseInput', () => {
  const ok = { description: ' Lunch ', amount: 12.345, category: 'Food', date: '2026-12-13' };

  it('trims text and rounds money to cents', () => {
    const v = expenseInput.parse(ok);
    expect(v.description).toBe('Lunch');
    expect(v.amount).toBe(12.35);
  });
  it.each([
    ['negative amount', { ...ok, amount: -5 }],
    ['zero amount', { ...ok, amount: 0 }],
    ['NaN amount', { ...ok, amount: Number.NaN }],
    ['string amount', { ...ok, amount: '5' }],
    ['huge amount', { ...ok, amount: 1e12 }],
    ['impossible date', { ...ok, date: '2026-02-30' }],
    ['empty description', { ...ok, description: '   ' }],
    ['long description', { ...ok, description: 'x'.repeat(121) }],
  ])('rejects %s', (_name, input) => {
    expect(expenseInput.safeParse(input).success).toBe(false);
  });
});

describe('registerSchema', () => {
  const ok = { email: ' Nk@Example.COM ', password: 'long-enough-pw', monthlyIncome: 5000, savingsGoal: 1000 };

  it('lowercases and trims the email, and defaults the currency', () => {
    const v = registerSchema.parse(ok);
    expect(v.email).toBe('nk@example.com');
    expect(v.currency).toBe('QAR');
  });
  it('rejects weak or invalid input', () => {
    expect(registerSchema.safeParse({ ...ok, password: 'short' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, email: 'nope' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, monthlyIncome: -1 }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, savingsGoal: 6000 }).success).toBe(false);
    expect(registerSchema.safeParse({ ...ok, currency: 'XXX' }).success).toBe(false);
  });
});

describe('queries and budgets', () => {
  it('applies list defaults and coerces numbers', () => {
    const q = expenseQuery.parse({ min: '5', page: '2' });
    expect(q).toMatchObject({ min: 5, page: 2, pageSize: 25, sort: 'date_desc' });
    expect(expenseQuery.safeParse({ pageSize: '500' }).success).toBe(false);
    expect(expenseQuery.safeParse({ sort: 'DROP TABLE' }).success).toBe(false);
  });
  it('validates budgets and recurring rules', () => {
    expect(budgetInput.parse({ category: 'ALL', amount: 3000 }).alertThreshold).toBe(80);
    expect(budgetInput.safeParse({ category: 'Food', amount: 100, alertThreshold: 150 }).success).toBe(false);
    expect(
      recurringInput.safeParse({ description: 'Rent', amount: 2000, category: 'Rent', dayOfMonth: 29, startMonth: '2026-12' }).success,
    ).toBe(false);
  });
});
