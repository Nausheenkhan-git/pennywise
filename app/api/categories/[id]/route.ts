import { ApiError, json, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { FALLBACK_CATEGORY } from '@/app/lib/categories';
import { prisma } from '@/app/lib/prisma';

type Ctx = { params: Promise<{ id: string }> };

// Deleting a category moves its expenses and recurring rules to "Other" and drops its budget.
export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const category = await prisma.category.findFirst({ where: { id, userId: user.id } });
  if (!category) throw new ApiError(404, 'Category not found');

  await prisma.$transaction([
    prisma.expense.updateMany({ where: { userId: user.id, category: category.name }, data: { category: FALLBACK_CATEGORY } }),
    prisma.recurring.updateMany({ where: { userId: user.id, category: category.name }, data: { category: FALLBACK_CATEGORY } }),
    prisma.budget.deleteMany({ where: { userId: user.id, category: category.name } }),
    prisma.category.delete({ where: { id: category.id } }),
  ]);
  return json({ ok: true });
});
