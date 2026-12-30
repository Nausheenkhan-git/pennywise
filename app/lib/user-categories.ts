import { prisma } from './prisma';
import { DEFAULT_CATEGORIES } from './categories';
import { ApiError } from './api';

export async function allowedCategories(userId: string): Promise<string[]> {
  const custom = await prisma.category.findMany({ where: { userId }, select: { name: true } });
  return [...DEFAULT_CATEGORIES, ...custom.map((c) => c.name)];
}

export async function assertCategory(userId: string, category: string): Promise<void> {
  const allowed = await allowedCategories(userId);
  if (!allowed.includes(category)) {
    throw new ApiError(400, 'Unknown category', { category: 'Choose one of your categories' });
  }
}
