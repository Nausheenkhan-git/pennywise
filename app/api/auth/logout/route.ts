import { json, route } from '@/app/lib/api';
import { endSession } from '@/app/lib/auth';

export const POST = route(async () => {
  await endSession();
  return json({ ok: true });
});
