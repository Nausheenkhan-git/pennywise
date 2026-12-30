import { ApiError, json, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { prisma } from '@/app/lib/prisma';
import { serializeRecurring } from '@/app/lib/serialize';
import { assertCategory } from '@/app/lib/user-categories';
import { recurringInput } from '@/app/lib/validation';

const MAX_RULES = 30;

export const GET = route(async () => {
  const user = await requireUser();
  const rules = await prisma.recurring.findMany({
    where: { userId: user.id },
    orderBy: [{ dayOfMonth: 'asc' }, { createdAt: 'asc' }],
  });
  return json({ recurring: rules.map(serializeRecurring) });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const input = await readJson(req, recurringInput);
  await assertCategory(user.id, input.category);

  if ((await prisma.recurring.count({ where: { userId: user.id } })) >= MAX_RULES) {
    throw new ApiError(400, `You can have at most ${MAX_RULES} recurring expenses`);
  }
  const rule = await prisma.recurring.create({ data: { ...input, userId: user.id } });
  return json({ recurring: serializeRecurring(rule) }, 201);
});
