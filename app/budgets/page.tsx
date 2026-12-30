'use client';

import { useState } from 'react';
import DashboardLayout, { useUser } from '../components/DashboardLayout';
import { SelectField, TextField } from '../components/fields';
import { useToast } from '../components/Toast';
import { useCategories } from '../components/useCategories';
import { ALL_CATEGORIES_KEY } from '../lib/categories';
import { apiSend, ClientApiError, errorMessage, useApi } from '../lib/client';
import { formatMoney } from '../lib/currency';
import { formatMonthLabel, monthOf, toLocalISODate } from '../lib/dates';
import type { BudgetDTO } from '../lib/types';

const STATUS_COLOR = { ok: 'var(--gain)', warning: 'var(--cat-3)', over: 'var(--spend)' } as const;
const label = (category: string) => (category === ALL_CATEGORIES_KEY ? 'Overall monthly budget' : category);

export default function BudgetsPage() {
  return (
    <DashboardLayout>
      <Budgets />
    </DashboardLayout>
  );
}

function Budgets() {
  const { user } = useUser();
  const toast = useToast();
  const cats = useCategories();
  const [month] = useState(() => monthOf(toLocalISODate()));
  const { data, error, reload } = useApi<{ budgets: BudgetDTO[] }>(`/api/budgets?month=${month}`);
  const fmt = (n: number) => formatMoney(n, user.currency);

  const [category, setCategory] = useState(ALL_CATEGORIES_KEY);
  const [amount, setAmount] = useState('');
  const [threshold, setThreshold] = useState('80');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);

  const budgets = [...(data?.budgets ?? [])].sort((a, b) => (a.category === ALL_CATEGORIES_KEY ? -1 : b.category === ALL_CATEGORIES_KEY ? 1 : a.category.localeCompare(b.category)));
  const existing = budgets.find((b) => b.category === category);

  function edit(b: BudgetDTO) {
    setCategory(b.category);
    setAmount(String(b.amount));
    setThreshold(String(b.alertThreshold));
    setFields({});
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setFields({});
    const amt = Number(amount);
    const thr = Number(threshold);
    if (!amount.trim() || !Number.isFinite(amt)) return setFields({ amount: 'Enter an amount' });
    if (!Number.isInteger(thr)) return setFields({ alertThreshold: 'Enter a whole number from 1 to 100' });
    setBusy(true);
    try {
      await apiSend('/api/budgets', 'PUT', { category, amount: amt, alertThreshold: thr });
      toast.success(existing ? 'Budget updated' : 'Budget set');
      setAmount('');
      reload();
    } catch (err) {
      if (err instanceof ClientApiError && err.fields) setFields(err.fields);
      else toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: string) {
    try {
      await apiSend(`/api/budgets?category=${encodeURIComponent(c)}`, 'DELETE');
      toast.success('Budget removed');
      setConfirm(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div className="space-y-12">
      <header>
        <p className="eyebrow">Budgets</p>
        <h1 className="page-title mt-2">Limits that carry over</h1>
        <p className="mt-2 text-muted">
          Each budget resets on the 1st. Progress below is for {formatMonthLabel(month)}.
        </p>
      </header>

      {error && <p className="field-error" role="alert">{error}</p>}

      <section aria-label="Your budgets">
        {data && budgets.length === 0 && (
          <p className="text-sm text-muted">No budgets yet. Start with an overall limit for the month, then add the categories you want to watch.</p>
        )}
        <ul>
          {budgets.map((b) => (
            <li key={b.id} className="row-rule py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-medium">{label(b.category)}</h2>
                <p className="num text-sm text-muted">
                  {fmt(b.spent)} of {fmt(b.amount)}
                </p>
              </div>
              <div className="mt-2 h-2 rounded-full bg-rule" role="progressbar" aria-label={`${label(b.category)} used`} aria-valuenow={Math.min(100, Math.round(b.percent))} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, b.percent)}%`, background: STATUS_COLOR[b.status] }} />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className={b.status === 'over' ? 'font-medium text-spend' : 'text-muted'}>
                  {b.status === 'over' ? `Over by ${fmt(b.spent - b.amount)}` : `${fmt(b.amount - b.spent)} left`} · warns at {b.alertThreshold}%
                </span>
                {confirm === b.category ? (
                  <span className="inline-flex gap-2">
                    <button className="btn btn-danger btn-sm" onClick={() => remove(b.category)}>Remove</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(null)}>Keep</button>
                  </span>
                ) : (
                  <span className="inline-flex gap-3">
                    <button className="link" onClick={() => edit(b)}>Edit</button>
                    <button className="link text-spend" onClick={() => setConfirm(b.category)}>Remove</button>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="set-budget" className="panel p-5">
        <h2 id="set-budget" className="section-title">{existing ? `Update ${label(category).toLowerCase()}` : 'Set a budget'}</h2>
        <form onSubmit={save} noValidate className="mt-4 grid gap-4 sm:grid-cols-3">
          <SelectField label="Applies to" value={category} onChange={(e) => setCategory(e.target.value)} error={fields.category}>
            <option value={ALL_CATEGORIES_KEY}>Overall monthly budget</option>
            {cats.names.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </SelectField>
          <TextField label={`Limit (${user.currency})`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} error={fields.amount} placeholder="3000" />
          <TextField label="Warn me at (%)" inputMode="numeric" value={threshold} onChange={(e) => setThreshold(e.target.value)} error={fields.alertThreshold} />
          <div className="sm:col-span-3">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : existing ? 'Update budget' : 'Set budget'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
