import { route } from '@/app/lib/api';
import { requireUser } from '@/app/lib/auth';
import { toCsv } from '@/app/lib/csv';
import { fromDbDate } from '@/app/lib/dates';
import { prisma } from '@/app/lib/prisma';

export const GET = route(async () => {
  const user = await requireUser();
  const expenses = await prisma.expense.findMany({
    where: { userId: user.id },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });

  const csv = toCsv([
    ['date', 'description', 'amount', 'category'],
    ...expenses.map((e) => [fromDbDate(e.date), e.description, Number(e.amount).toFixed(2), e.category]),
  ]);

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="pennywise-expenses.csv"',
      'Cache-Control': 'no-store',
    },
  });
});
