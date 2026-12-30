import { ApiError, json, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { prisma } from '@/app/lib/prisma';
import { recurringPatch } from '@/app/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route<Ctx>(async (req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const { isActive } = await readJson(req, recurringPatch);
  const { count } = await prisma.recurring.updateMany({ where: { id, userId: user.id }, data: { isActive } });
  if (count === 0) throw new ApiError(404, 'Recurring expense not found');
  return json({ ok: true });
});

export const DELETE = route<Ctx>(async (_req, { params }) => {
  const user = await requireUser();
  const { id } = await params;
  const { count } = await prisma.recurring.deleteMany({ where: { id, userId: user.id } });
  if (count === 0) throw new ApiError(404, 'Recurring expense not found');
  return json({ ok: true });
});
