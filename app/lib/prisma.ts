import { PrismaClient } from '@prisma/client';

// One client per server instance. Without this, every hot reload in dev and every
// route file in production opens its own connection pool.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
