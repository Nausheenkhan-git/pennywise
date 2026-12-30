'use client';

import { useApi } from '../lib/client';
import type { CategoryDTO } from '../lib/types';

/** Default categories followed by the user's own, as plain names. */
export function useCategories() {
  const { data, reload } = useApi<{ defaults: string[]; custom: CategoryDTO[] }>('/api/categories');
  const names = data ? [...data.defaults, ...data.custom.map((c) => c.name)] : [];
  return { names, custom: data?.custom ?? [], ready: !!data, reload };
}
