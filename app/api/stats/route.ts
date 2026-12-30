import { json, parseQuery, route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { addDays, addMonths, fromDbDate, monthOf, monthRange, toDbDate } from '@/app/lib/dates';
import { prisma } from '@/app/lib/prisma';
import { statsQuery } from '@/app/lib/validation';
import type { StatsDTO } from '@/app/lib/types';

const MAX_MONTHS = 60;

export const GET = route(async (req) => {
  const user = await requireUser();
  const { month, today } = parseQuery(req.url, statsQuery);
  const income = Number(user.monthlyIncome);
  const goal = Number(user.savingsGoal);

  const { start, end } = monthRange(month);
  const weekStart = addDays(today, -6);

  const [monthly, byCategory, byDay] = await Promise.all([
    prisma.$queryRaw<{ month: string; spent: number }[]>`
      SELECT to_char("date", 'YYYY-MM') AS month, SUM("amount")::float8 AS spent
      FROM "Expense" WHERE "userId" = ${user.id}
      GROUP BY 1 ORDER BY 1`,
    prisma.expense.groupBy({
      by: ['category'],
      where: { userId: user.id, date: { gte: toDbDate(start), lt: toDbDate(end) } },
      _sum: { amount: true },
    }),
    prisma.expense.groupBy({
      by: ['date'],
      where: { userId: user.id, date: { gte: toDbDate(weekStart), lte: toDbDate(today) } },
      _sum: { amount: true },
    }),
  ]);

  // One row per month from the first expense to now, including months with no spending.
  const spentByMonth = new Map(monthly.map((m) => [m.month, m.spent]));
  const thisMonth = monthOf(today);
  let cursor = monthly[0]?.month ?? thisMonth;
  if (cursor < addMonths(thisMonth, -(MAX_MONTHS - 1))) cursor = addMonths(thisMonth, -(MAX_MONTHS - 1));
  const months: StatsDTO['months'] = [];
  while (cursor <= thisMonth) {
    const spent = Math.round((spentByMonth.get(cursor) ?? 0) * 100) / 100;
    const saved = Math.round((income - spent) * 100) / 100;
    months.push({ month: cursor, spent, saved, goalMet: goal > 0 && saved >= goal });
    cursor = addMonths(cursor, 1);
  }

  const dayTotals = new Map(byDay.map((d) => [fromDbDate(d.date), Number(d._sum.amount ?? 0)]));
  const daily = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    return { date, total: dayTotals.get(date) ?? 0 };
  });

  const body: StatsDTO = {
    months,
    categories: byCategory
      .map((c) => ({ category: c.category, total: Number(c._sum.amount ?? 0) }))
      .sort((a, b) => b.total - a.total),
    daily,
    monthsGoalMet: months.filter((m) => m.goalMet).length,
  };
  return json(body);
});
