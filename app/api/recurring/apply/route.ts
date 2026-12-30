import { json, readJson, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { toDbDate } from '@/app/lib/dates';
import { prisma } from '@/app/lib/prisma';
import { dueOccurrences } from '@/app/lib/recurring';
import { applyRecurringInput } from '@/app/lib/validation';

/**
 * Creates the expenses that recurring rules owe up to `today`. The app calls this
 * when the dashboard loads, so no scheduled job is needed. Each rule is claimed
 * with a compare-and-set on lastAppliedMonth, so concurrent calls cannot double-insert.
 */
export const POST = route(async (req) => {
  const user = await requireUser();
  const { today } = await readJson(req, applyRecurringInput);

  const rules = await prisma.recurring.findMany({ where: { userId: user.id, isActive: true } });
  let created = 0;

  for (const rule of rules) {
    const due = dueOccurrences(rule, today);
    if (due.length === 0) continue;

    created += await prisma.$transaction(async (tx) => {
      const claimed = await tx.recurring.updateMany({
        where: { id: rule.id, lastAppliedMonth: rule.lastAppliedMonth },
        data: { lastAppliedMonth: due[due.length - 1].month },
      });
      if (claimed.count !== 1) return 0;
      const { count } = await tx.expense.createMany({
        data: due.map((d) => ({
          userId: user.id,
          description: rule.description,
          amount: rule.amount,
          category: rule.category,
          date: toDbDate(d.date),
        })),
      });
      return count;
    });
  }
  return json({ created });
});
