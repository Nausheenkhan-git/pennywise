import { ApiError, json, readJson, route } from '@/app/lib/api';
import { endSession, requireUser } from '@/app/lib/auth';
import { verifyPassword } from '@/app/lib/password';
import { prisma } from '@/app/lib/prisma';
import { serializeUser } from '@/app/lib/serialize';
import { deleteAccountSchema, profileSchema } from '@/app/lib/validation';

export const GET = route(async () => {
  const user = await requireUser();
  return json({ user: serializeUser(user) });
});

export const PATCH = route(async (req) => {
  const user = await requireUser();
  const input = await readJson(req, profileSchema);

  const income = input.monthlyIncome ?? Number(user.monthlyIncome);
  const goal = input.savingsGoal ?? Number(user.savingsGoal);
  if (goal > income) {
    throw new ApiError(400, 'Your savings goal cannot be more than your income', {
      savingsGoal: 'Your savings goal cannot be more than your income',
    });
  }

  const updated = await prisma.user.update({ where: { id: user.id }, data: input });
  return json({ user: serializeUser(updated) });
});

export const DELETE = route(async (req) => {
  const user = await requireUser();
  const { password } = await readJson(req, deleteAccountSchema);
  if (!(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(403, 'Incorrect password', { password: 'Incorrect password' });
  }
  // Expenses, budgets, recurring rules and categories are removed by ON DELETE CASCADE.
  await prisma.user.delete({ where: { id: user.id } });
  await endSession();
  return json({ ok: true });
});
