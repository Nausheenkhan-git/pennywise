import { Prisma } from '@prisma/client';
import { ApiError, json, readJson, route } from '@/app/lib/api';
import { startSession } from '@/app/lib/auth';
import { hashPassword } from '@/app/lib/password';
import { prisma } from '@/app/lib/prisma';
import { clientIp, rateLimit } from '@/app/lib/rate-limit';
import { serializeUser } from '@/app/lib/serialize';
import { registerSchema } from '@/app/lib/validation';

const EXISTS = 'An account with this email already exists';

export const POST = route(async (req) => {
  await rateLimit(`register:${clientIp(req)}`, 10, 60 * 60 * 1000);
  const input = await readJson(req, registerSchema);

  const existing = await prisma.user.findFirst({
    where: { email: { equals: input.email, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) throw new ApiError(409, EXISTS, { email: EXISTS });

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: await hashPassword(input.password),
        monthlyIncome: input.monthlyIncome,
        savingsGoal: input.savingsGoal,
        currency: input.currency,
      },
    });
    await startSession(user.id, user.sessionVersion);
    return json({ user: serializeUser(user) }, 201);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ApiError(409, EXISTS, { email: EXISTS });
    }
    throw err;
  }
});
