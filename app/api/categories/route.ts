import { ApiError, json, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { DEFAULT_CATEGORIES, MAX_CUSTOM_CATEGORIES } from '@/app/lib/categories';
import { prisma } from '@/app/lib/prisma';
import { categoryInput } from '@/app/lib/validation';

export const GET = route(async () => {
  const user = await requireUser();
  const custom = await prisma.category.findMany({
    where: { userId: user.id },
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  });
  return json({ defaults: DEFAULT_CATEGORIES, custom });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const { name } = await readJson(req, categoryInput);

  const custom = await prisma.category.findMany({ where: { userId: user.id }, select: { name: true } });
  if (custom.length >= MAX_CUSTOM_CATEGORIES) {
    throw new ApiError(400, `You can add at most ${MAX_CUSTOM_CATEGORIES} custom categories`);
  }
  const taken = [...DEFAULT_CATEGORIES, ...custom.map((c) => c.name)].some(
    (c) => c.toLowerCase() === name.toLowerCase(),
  );
  if (taken) throw new ApiError(409, 'That category already exists', { name: 'That category already exists' });

  const created = await prisma.category.create({ data: { userId: user.id, name } });
  return json({ category: { id: created.id, name: created.name } }, 201);
});
