import { prisma } from './prisma';
import { ApiError } from './api';

/**
 * Fixed-window counter stored in Postgres, so it holds across serverless instances.
 * Throws 429 once `limit` hits within `windowMs` are exceeded for `key`.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<void> {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  const rows = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < ${now} THEN ${resetAt} ELSE "RateLimit"."resetAt" END
    RETURNING "count", "resetAt"`;

  // Occasionally sweep expired rows so the table stays small.
  if (Math.random() < 0.02) {
    await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: now } } });
  }

  const row = rows[0];
  if (row && row.count > limit) {
    const minutes = Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 60000));
    throw new ApiError(429, `Too many attempts. Try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`);
  }
}

export async function clearRateLimit(key: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key } });
}

export function clientIp(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}
