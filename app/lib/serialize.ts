import type { Expense, Recurring, User } from '@prisma/client';
import { fromDbDate } from './dates';
import type { ExpenseDTO, RecurringDTO, UserDTO } from './types';

export const serializeUser = (u: User): UserDTO => ({
  id: u.id,
  email: u.email,
  monthlyIncome: Number(u.monthlyIncome),
  savingsGoal: Number(u.savingsGoal),
  currency: u.currency,
  createdAt: u.createdAt.toISOString(),
});

export const serializeExpense = (e: Expense): ExpenseDTO => ({
  id: e.id,
  description: e.description,
  amount: Number(e.amount),
  category: e.category,
  date: fromDbDate(e.date),
});

export const serializeRecurring = (r: Recurring): RecurringDTO => ({
  id: r.id,
  description: r.description,
  amount: Number(r.amount),
  category: r.category,
  dayOfMonth: r.dayOfMonth,
  isActive: r.isActive,
  startMonth: r.startMonth,
});
