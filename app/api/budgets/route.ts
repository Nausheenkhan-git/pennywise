import { json, parseQuery, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { ALL_CATEGORIES_KEY } from '@/app/lib/categories';
import { budgetProgress } from '@/app/lib/budget';
import { monthRange, toDbDate } from '@/app/lib/dates';
import { prisma } from '@/app/lib/prisma';
import { assertCategory } from '@/app/lib/user-categories';
import { budgetDeleteQuery, budgetInput, budgetQuery } from '@/app/lib/validation';
import type { BudgetDTO } from '@/app/lib/types';

export const GET = route(async (req) => {
  const user = await requireUser();
  const { month } = parseQuery(req.url, budgetQuery);
  const { start, end } = monthRange(month);

  const [budgets, spentRows] = await Promise.all([
    prisma.budget.findMany({ where: { userId: user.id }, orderBy: { createdAt: 'asc' } }),
    prisma.expense.groupBy({
      by: ['category'],
      where: { userId: user.id, date: { gte: toDbDate(start), lt: toDbDate(end) } },
      _sum: { amount: true },
    }),
  ]);

  const spentBy = new Map(spentRows.map((r) => [r.category, Number(r._sum.amount ?? 0)]));
  const totalSpent = [...spentBy.values()].reduce((a, b) => a + b, 0);

  const result: BudgetDTO[] = budgets.map((b) => {
    const spent = b.category === ALL_CATEGORIES_KEY ? totalSpent : (spentBy.get(b.category) ?? 0);
    const amount = Number(b.amount);
    const { percent, status } = budgetProgress(spent, amount, b.alertThreshold);
    return {
      id: b.id,
      category: b.category,
      amount,
      alertThreshold: b.alertThreshold,
      spent: Math.round(spent * 100) / 100,
      percent,
      status,
    };
  });
  return json({ budgets: result });
});

export const PUT = route(async (req) => {
  const user = await requireUser();
  const input = await readJson(req, budgetInput);
  if (input.category !== ALL_CATEGORIES_KEY) await assertCategory(user.id, input.category);

  const budget = await prisma.budget.upsert({
    where: { userId_category: { userId: user.id, category: input.category } },
    create: { ...input, userId: user.id },
    update: { amount: input.amount, alertThreshold: input.alertThreshold },
  });
  return json({ id: budget.id });
});

export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { category } = parseQuery(req.url, budgetDeleteQuery);
  await prisma.budget.deleteMany({ where: { userId: user.id, category } });
  return json({ ok: true });
});
