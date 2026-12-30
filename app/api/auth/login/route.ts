import { ApiError, json, readJson, route } from '@/app/lib/api';
import { startSession } from '@/app/lib/auth';
import { hashPassword, verifyPassword } from '@/app/lib/password';
import { prisma } from '@/app/lib/prisma';
import { clearRateLimit, clientIp, rateLimit } from '@/app/lib/rate-limit';
import { serializeUser } from '@/app/lib/serialize';
import { loginSchema } from '@/app/lib/validation';

const WINDOW = 15 * 60 * 1000;

export const POST = route(async (req) => {
  const ip = clientIp(req);
  const input = await readJson(req, loginSchema);
  const accountKey = `login:${ip}:${input.email}`;
  await rateLimit(`login-ip:${ip}`, 40, WINDOW);
  await rateLimit(accountKey, 8, WINDOW);

  const user = await prisma.user.findFirst({
    where: { email: { equals: input.email, mode: 'insensitive' } },
  });

  // Do the same amount of hashing work whether or not the account exists.
  let ok = false;
  if (user?.passwordHash) ok = await verifyPassword(input.password, user.passwordHash);
  else await hashPassword(input.password);

  if (!user || !ok) throw new ApiError(401, 'Incorrect email or password');

  await clearRateLimit(accountKey);
  await startSession(user.id, user.sessionVersion);
  return json({ user: serializeUser(user) });
});
