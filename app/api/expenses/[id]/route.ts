import { ApiError, json, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { toDbDate } from '@/app/lib/dates';
import { prisma } from '@/app/lib/prisma';
import { serializeExpense } from '@/app/lib/serialize';
import { assertCategory } from '@/app/lib/user-categories';
import { expenseInput } from '@/app/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const expense = await prisma.expense.findFirst({ where: { id, userId: user.id } });
  if (!expense) throw new ApiError(404, 'Expense not found');
  return json({ expense: serializeExpense(expense) });
});

export const PUT = route<Ctx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const input = await readJson(req, expenseInput);
  await assertCategory(user.id, input.category);

  const { count } = await prisma.expense.updateMany({
    where: { id, userId: user.id },
    data: { ...input, date: toDbDate(input.date) },
  });
  if (count === 0) throw new ApiError(404, 'Expense not found');

  const expense = await prisma.expense.findFirstOrThrow({ where: { id, userId: user.id } });
  return json({ expense: serializeExpense(expense) });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const { count } = await prisma.expense.deleteMany({ where: { id, userId: user.id } });
  if (count === 0) throw new ApiError(404, 'Expense not found');
  return json({ ok: true });
});
