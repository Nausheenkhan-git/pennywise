export const DEFAULT_CATEGORIES = [
  'Food',
  'Transport',
  'Rent',
  'Subscriptions',
  'Entertainment',
  'Shopping',
  'Education',
  'Health',
  'Bills',
  'Other',
] as const;

export const FALLBACK_CATEGORY = 'Other';
export const ALL_CATEGORIES_KEY = 'ALL';
export const MAX_CUSTOM_CATEGORIES = 20;

// Category colours live in CSS (--cat-1..--cat-8) so they follow the theme.
// Defaults get a fixed slot; custom categories hash into one.
export function categorySlot(name: string): number {
  const idx = (DEFAULT_CATEGORIES as readonly string[]).indexOf(name);
  if (idx >= 0) return (idx % 8) + 1;
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return (h % 8) + 1;
}

export const categoryColor = (name: string): string => `var(--cat-${categorySlot(name)})`;
