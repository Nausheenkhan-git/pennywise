import type { Prisma } from '@prisma/client';
import { json, parseQuery, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { monthRange, toDbDate } from '@/app/lib/dates';
import { prisma } from '@/app/lib/prisma';
import { serializeExpense } from '@/app/lib/serialize';
import { assertCategory } from '@/app/lib/user-categories';
import { expenseInput, expenseQuery } from '@/app/lib/validation';
import type { ExpensePage } from '@/app/lib/types';

const ORDER: Record<string, Prisma.ExpenseOrderByWithRelationInput[]> = {
  date_desc: [{ date: 'desc' }, { id: 'desc' }],
  date_asc: [{ date: 'asc' }, { id: 'asc' }],
  amount_desc: [{ amount: 'desc' }, { id: 'desc' }],
  amount_asc: [{ amount: 'asc' }, { id: 'asc' }],
};

export const GET = route(async (req) => {
  const user = await requireUser();
  const q = parseQuery(req.url, expenseQuery);

  const date: Prisma.DateTimeFilter = {};
  if (q.month) {
    const { start, end } = monthRange(q.month);
    date.gte = toDbDate(start);
    date.lt = toDbDate(end);
  }
  if (q.from && (!date.gte || toDbDate(q.from) > (date.gte as Date))) date.gte = toDbDate(q.from);
  if (q.to) date.lte = toDbDate(q.to);

  const where: Prisma.ExpenseWhereInput = { userId: user.id };
  if (Object.keys(date).length) where.date = date;
  if (q.category) where.category = q.category;
  if (q.q) where.description = { contains: q.q, mode: 'insensitive' };
  if (q.min !== undefined || q.max !== undefined) {
    where.amount = { ...(q.min !== undefined && { gte: q.min }), ...(q.max !== undefined && { lte: q.max }) };
  }

  const [items, total, agg] = await Promise.all([
    prisma.expense.findMany({
      where,
      orderBy: ORDER[q.sort],
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
    }),
    prisma.expense.count({ where }),
    prisma.expense.aggregate({ where, _sum: { amount: true } }),
  ]);

  const body: ExpensePage = {
    items: items.map(serializeExpense),
    total,
    page: q.page,
    pageSize: q.pageSize,
    sum: Number(agg._sum.amount ?? 0),
  };
  return json(body);
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const input = await readJson(req, expenseInput);
  await assertCategory(user.id, input.category);

  const expense = await prisma.expense.create({
    data: { ...input, date: toDbDate(input.date), userId: user.id },
  });
  return json({ expense: serializeExpense(expense) }, 201);
});
