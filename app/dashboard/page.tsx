'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout, { useUser } from '../components/DashboardLayout';
import ExpenseForm from '../components/ExpenseForm';
import { useToast } from '../components/Toast';
import { useCategories } from '../components/useCategories';
import { categoryColor } from '../lib/categories';
import { apiSend, useApi } from '../lib/client';
import { formatMoney } from '../lib/currency';
import {
  addMonths, daysInMonth, daysLeftInMonth, formatDisplayDate, formatMonthLabel,
  formatShortMonth, formatShortWeekday, monthOf, toLocalISODate,
} from '../lib/dates';
import type { BudgetDTO, ExpensePage, StatsDTO } from '../lib/types';

const SpendChart = dynamic(() => import('../components/SpendChart'), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-panel bg-rule/40" />,
});

type View = 'week' | 'months' | 'years';
const VIEWS: { id: View; label: string }[] = [
  { id: 'week', label: 'Last 7 days' },
  { id: 'months', label: 'Months' },
  { id: 'years', label: 'Years' },
];

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <Overview />
    </DashboardLayout>
  );
}

function Overview() {
  const { user } = useUser();
  const toast = useToast();
  const today = useMemo(() => toLocalISODate(), []);
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState(thisMonth);
  const [view, setView] = useState<View>('week');
  const fmt = useCallback((n: number) => formatMoney(n, user.currency), [user.currency]);

  const stats = useApi<StatsDTO>(`/api/stats?month=${month}&today=${today}`);
  const recent = useApi<ExpensePage>(`/api/expenses?month=${month}&pageSize=6`);
  const budgets = useApi<{ budgets: BudgetDTO[] }>(`/api/budgets?month=${month}`);
  const cats = useCategories();

  const { reload: reloadStats } = stats;
  const { reload: reloadRecent } = recent;
  const { reload: reloadBudgets } = budgets;
  const reloadAll = useCallback(() => {
    reloadStats();
    reloadRecent();
    reloadBudgets();
  }, [reloadStats, reloadRecent, reloadBudgets]);

  // Add any recurring expenses that have come due since the last visit.
  useEffect(() => {
    apiSend<{ created: number }>('/api/recurring/apply', 'POST', { today })
      .then(({ created }) => {
        if (created > 0) {
          toast.success(`Added ${created} recurring expense${created === 1 ? '' : 's'}`);
          reloadAll();
        }
      })
      .catch(() => {
        // Not critical to the page; the next visit retries.
      });
  }, [today, toast, reloadAll]);

  const spent = stats.data ? stats.data.categories.reduce((s, c) => s + c.total, 0) : 0;
  const overall = budgets.data?.budgets.find((b) => b.category === 'ALL');
  const base = overall ? overall.amount : user.monthlyIncome;
  const left = user.monthlyIncome - spent;
  const saved = Math.max(0, left);
  const goalPct = user.savingsGoal > 0 ? Math.min(100, (saved / user.savingsGoal) * 100) : 0;
  const flagged = (budgets.data?.budgets ?? []).filter((b) => b.status !== 'ok');
  const isCurrent = month === thisMonth;

  const chart = useMemo(() => {
    if (!stats.data) return { data: [], reference: undefined as number | undefined, label: '' };
    if (view === 'week') {
      return {
        data: stats.data.daily.map((d) => ({ label: formatShortWeekday(d.date), value: d.total })),
        reference: overall ? overall.amount / daysInMonth(thisMonth) : undefined,
        label: 'Daily pace',
      };
    }
    if (view === 'months') {
      return {
        data: stats.data.months.slice(-12).map((m) => ({ label: formatShortMonth(m.month), value: m.spent })),
        reference: overall?.amount,
        label: 'Budget',
      };
    }
    const byYear = new Map<string, number>();
    for (const m of stats.data.months) byYear.set(m.month.slice(0, 4), (byYear.get(m.month.slice(0, 4)) ?? 0) + m.spent);
    return { data: [...byYear].map(([label, value]) => ({ label, value })), reference: undefined, label: '' };
  }, [stats.data, view, overall, thisMonth]);

  return (
    <div className="space-y-12">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">Overview</p>
          <div className="flex items-center gap-2">
            <button className="btn btn-ghost btn-sm" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>
              ←
            </button>
            <span className="min-w-36 text-center text-sm font-medium" aria-live="polite">
              {formatMonthLabel(month)}
            </span>
            <button className="btn btn-ghost btn-sm" aria-label="Next month" disabled={isCurrent} onClick={() => setMonth(addMonths(month, 1))}>
              →
            </button>
          </div>
        </div>

        <h1 className="page-title mt-4 text-balance">
          {stats.data ? (
            isCurrent ? (
              <>
                You&apos;ve spent <span className="num">{fmt(spent)}</span> of <span className="num">{fmt(base)}</span>. {daysLeftInMonth(today)} {daysLeftInMonth(today) === 1 ? 'day' : 'days'} left.
              </>
            ) : (
              <>
                In {formatMonthLabel(month)} you spent <span className="num">{fmt(spent)}</span> of <span className="num">{fmt(base)}</span>.
              </>
            )
          ) : (
            <span className="text-muted">Loading your month…</span>
          )}
        </h1>
        <p className="mt-2 text-sm text-muted">{overall ? 'Measured against your monthly budget.' : 'Measured against your monthly income. Set a budget to track against a limit instead.'}</p>
      </header>

      {stats.error && (
        <div className="panel p-5">
          <p className="font-medium">Couldn&apos;t load this month.</p>
          <p className="mt-1 text-sm text-muted">{stats.error}</p>
          <button className="btn btn-primary btn-sm mt-3" onClick={reloadAll}>
            Try again
          </button>
        </div>
      )}

      {isCurrent && cats.ready && (
        <section aria-labelledby="quick-add">
          <h2 id="quick-add" className="section-title mb-3">
            Add an expense
          </h2>
          <div className="panel p-4">
            <ExpenseForm inline categories={cats.names} currency={user.currency} submitLabel="Add" onSaved={reloadAll} />
          </div>
        </section>
      )}

      <section aria-label="Month in numbers" className={`grid grid-cols-2 gap-y-6 sm:grid-cols-4 ${stats.loading ? 'opacity-60' : ''}`}>
        <Figure label="Income" value={fmt(user.monthlyIncome)} />
        <Figure label="Spent" value={fmt(spent)} tone={spent > user.monthlyIncome ? 'spend' : undefined} />
        <Figure label="Left" value={fmt(left)} tone={left < 0 ? 'spend' : 'gain'} />
        <div className="border-rule sm:border-l sm:pl-6">
          <p className="eyebrow">Savings goal</p>
          {user.savingsGoal > 0 ? (
            <>
              <p className="figure mt-1 text-2xl">{Math.round(goalPct)}%</p>
              <div className="mt-2 h-1.5 rounded-full bg-rule" role="progressbar" aria-valuenow={Math.round(goalPct)} aria-valuemin={0} aria-valuemax={100} aria-label="Savings goal progress">
                <div className="h-full rounded-full" style={{ width: `${goalPct}%`, background: 'var(--gain)' }} />
              </div>
              <p className="mt-1 text-xs text-muted">
                {fmt(saved)} of {fmt(user.savingsGoal)}
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">
              None set. <Link href="/profile" className="link">Add one</Link>
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="budget-heading">
        <h2 id="budget-heading" className="section-title mb-3">
          Budgets
        </h2>
        {flagged.length > 0 ? (
          <ul className="panel divide-y divide-rule">
            {flagged.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span className={b.status === 'over' ? 'font-medium text-spend' : 'font-medium'}>
                  {b.category === 'ALL' ? 'Monthly budget' : b.category}: {b.status === 'over' ? 'over by ' + fmt(b.spent - b.amount) : `${Math.round(b.percent)}% used`}
                </span>
                <span className="num text-muted">
                  {fmt(b.spent)} of {fmt(b.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : budgets.data && budgets.data.budgets.length > 0 ? (
          <p className="text-sm text-muted">Every budget is on track.</p>
        ) : (
          <p className="text-sm text-muted">
            No budgets yet. <Link href="/budgets" className="link">Set one</Link> to get a warning before you overspend.
          </p>
        )}
      </section>

      <section aria-labelledby="trend-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="trend-heading" className="section-title">
            Spending
          </h2>
          <div role="tablist" aria-label="Chart range" className="flex gap-1">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                role="tab"
                aria-selected={view === v.id}
                onClick={() => setView(v.id)}
                className={`rounded-control px-3 py-1 text-sm ${view === v.id ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <SpendChart data={chart.data} currency={user.currency} reference={chart.reference} referenceLabel={chart.label} />
      </section>

      <section aria-labelledby="cat-heading">
        <h2 id="cat-heading" className="section-title mb-3">
          Where it went
        </h2>
        {stats.data && stats.data.categories.length > 0 ? (
          <ul>
            {stats.data.categories.map((c) => {
              const pct = spent > 0 ? (c.total / spent) * 100 : 0;
              return (
                <li key={c.category} className="row-rule py-3">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2">
                      <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: categoryColor(c.category) }} />
                      {c.category}
                    </span>
                    <span className="num">
                      {fmt(c.total)} <span className="text-muted">· {Math.round(pct)}%</span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-rule" aria-hidden="true">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: categoryColor(c.category) }} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">{stats.data ? `Nothing logged for ${formatMonthLabel(month)} yet. Add your first expense, even a coffee.` : ''}</p>
        )}
      </section>

      <section aria-labelledby="recent-heading">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="recent-heading" className="section-title">
            Recent
          </h2>
          <Link href="/expenses" className="link text-sm">
            All expenses
          </Link>
        </div>
        {recent.data && recent.data.items.length > 0 ? (
          <ul>
            {recent.data.items.map((e) => (
              <li key={e.id} className="row-rule flex items-baseline justify-between gap-4 py-3 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{e.description}</p>
                  <p className="text-xs text-muted">
                    {formatDisplayDate(e.date)} · {e.category}
                  </p>
                </div>
                <span className="num shrink-0">{fmt(e.amount)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{recent.data ? 'No expenses this month.' : ''}</p>
        )}
      </section>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: 'gain' | 'spend' }) {
  return (
    <div className="border-rule pr-4 sm:border-l sm:pl-6 sm:first:border-l-0 sm:first:pl-0">
      <p className="eyebrow">{label}</p>
      <p className={`figure mt-1 text-2xl ${tone === 'spend' ? 'text-spend' : tone === 'gain' ? 'text-gain' : ''}`}>{value}</p>
    </div>
  );
}
