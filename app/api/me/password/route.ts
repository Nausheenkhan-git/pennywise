import { ApiError, json, readJson, route } from '@/app/lib/api';
import { requireUser, startSession } from '@/app/lib/auth';
import { hashPassword, verifyPassword } from '@/app/lib/password';
import { prisma } from '@/app/lib/prisma';
import { clientIp, rateLimit } from '@/app/lib/rate-limit';
import { passwordChangeSchema } from '@/app/lib/validation';

export const PATCH = route(async (req) => {
  const user = await requireUser();
  await rateLimit(`pwchange:${user.id}:${clientIp(req)}`, 8, 15 * 60 * 1000);
  const input = await readJson(req, passwordChangeSchema);

  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw new ApiError(403, 'Incorrect current password', { currentPassword: 'Incorrect current password' });
  }

  // Bumping sessionVersion signs out every other device; this one gets a fresh cookie.
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(input.newPassword), sessionVersion: { increment: 1 } },
  });
  await startSession(updated.id, updated.sessionVersion);
  return json({ ok: true });
});
