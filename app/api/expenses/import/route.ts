import { json, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { FALLBACK_CATEGORY } from '@/app/lib/categories';
import { toDbDate } from '@/app/lib/dates';
import { prisma } from '@/app/lib/prisma';
import { allowedCategories } from '@/app/lib/user-categories';
import { importSchema } from '@/app/lib/validation';

export const POST = route(async (req) => {
  const user = await requireUser();
  const { rows } = await readJson(req, importSchema);
  const allowed = new Map((await allowedCategories(user.id)).map((c) => [c.toLowerCase(), c]));

  let remapped = 0;
  const data = rows.map((r) => {
    const match = allowed.get(r.category.toLowerCase());
    if (!match) remapped++;
    return {
      userId: user.id,
      description: r.description,
      amount: r.amount,
      category: match ?? FALLBACK_CATEGORY,
      date: toDbDate(r.date),
    };
  });

  const { count } = await prisma.expense.createMany({ data });
  return json({ imported: count, remapped }, 201);
});
