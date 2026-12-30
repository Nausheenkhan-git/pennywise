import { z } from 'zod';
import { CURRENCY_CODES } from './currency';
import { isValidISODate, isValidMonth } from './dates';
import { ALL_CATEGORIES_KEY } from './categories';

export const MAX_AMOUNT = 10_000_000;

const roundMoney = (n: number) => Math.round(n * 100) / 100;

export const email = z
  .string({ error: 'Enter your email' })
  .trim()
  .toLowerCase()
  .min(3, 'Enter your email')
  .max(254, 'That email is too long')
  .email('Enter a valid email address');

export const password = z
  .string({ error: 'Enter a password' })
  .min(10, 'Use at least 10 characters')
  .max(128, 'Use at most 128 characters');

const positiveMoney = z
  .number({ error: 'Enter an amount' })
  .finite()
  .max(MAX_AMOUNT, 'That amount is too large')
  .transform(roundMoney)
  .refine((n) => n >= 0.01, 'Amount must be greater than zero');

const nonNegativeMoney = z
  .number({ error: 'Enter an amount' })
  .finite()
  .min(0, 'Cannot be negative')
  .max(MAX_AMOUNT, 'That amount is too large')
  .transform(roundMoney);

export const isoDate = z
  .string({ error: 'Choose a date' })
  .refine(isValidISODate, 'Use a real date like 2026-12-31');

export const month = z.string().refine(isValidMonth, 'Use a month like 2026-12');

export const currency = z.enum(CURRENCY_CODES, { error: 'Choose a supported currency' });

export const categoryName = z
  .string({ error: 'Choose a category' })
  .trim()
  .min(1, 'Choose a category')
  .max(30, 'Use at most 30 characters')
  .refine((s) => !/[\u0000-\u001f]/.test(s), 'Contains invalid characters');

export const registerSchema = z
  .object({
    email,
    password,
    monthlyIncome: positiveMoney,
    savingsGoal: nonNegativeMoney,
    currency: currency.default('QAR'),
  })
  .refine((v) => v.savingsGoal <= v.monthlyIncome, {
    path: ['savingsGoal'],
    message: 'Your savings goal cannot be more than your income',
  });

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Enter your password' }).min(1, 'Enter your password').max(128),
});

export const profileSchema = z
  .object({
    monthlyIncome: positiveMoney.optional(),
    savingsGoal: nonNegativeMoney.optional(),
    currency: currency.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(128),
  newPassword: password,
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Enter your password to confirm').max(128),
});

export const expenseInput = z.object({
  description: z.string({ error: 'Add a description' }).trim().min(1, 'Add a description').max(120, 'Use at most 120 characters'),
  amount: positiveMoney,
  category: categoryName,
  date: isoDate,
});

export const importSchema = z.object({
  rows: z
    .array(
      z.object({
        description: expenseInput.shape.description,
        amount: positiveMoney,
        category: z.string().trim().max(30).default(''),
        date: isoDate,
      }),
    )
    .min(1, 'No rows to import')
    .max(1000, 'Import at most 1,000 rows at a time'),
});

export const expenseQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: categoryName.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  min: z.coerce.number().min(0).optional(),
  max: z.coerce.number().min(0).optional(),
  month: month.optional(),
  sort: z.enum(['date_desc', 'date_asc', 'amount_desc', 'amount_asc']).default('date_desc'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const statsQuery = z.object({ month, today: isoDate });

export const budgetInput = z.object({
  category: z.union([z.literal(ALL_CATEGORIES_KEY), categoryName]),
  amount: positiveMoney,
  alertThreshold: z.number().int().min(1).max(100).default(80),
});

export const budgetQuery = z.object({ month });
export const budgetDeleteQuery = z.object({ category: categoryName });

export const recurringInput = z.object({
  description: expenseInput.shape.description,
  amount: positiveMoney,
  category: categoryName,
  dayOfMonth: z.number().int().min(1, 'Pick a day from 1 to 28').max(28, 'Pick a day from 1 to 28'),
  startMonth: month,
});

export const recurringPatch = z.object({ isActive: z.boolean() });
export const applyRecurringInput = z.object({ today: isoDate });

export const categoryInput = z.object({
  name: categoryName.refine((s) => s.toUpperCase() !== ALL_CATEGORIES_KEY, 'That name is reserved'),
});
