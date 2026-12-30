'use client';

import { useState } from 'react';
import DashboardLayout, { useUser } from '../components/DashboardLayout';
import { SelectField, TextField } from '../components/fields';
import { useToast } from '../components/Toast';
import { useCategories } from '../components/useCategories';
import { apiSend, ClientApiError, errorMessage, useApi } from '../lib/client';
import { formatMoney } from '../lib/currency';
import { addMonths, formatDisplayDate, monthOf, toLocalISODate } from '../lib/dates';
import type { RecurringDTO } from '../lib/types';

/** The next date a rule will charge, given today's date. */
function nextCharge(day: number, today: string): string {
  const thisMonth = monthOf(today);
  const month = day >= Number(today.slice(8, 10)) ? thisMonth : addMonths(thisMonth, 1);
  return `${month}-${String(day).padStart(2, '0')}`;
}

export default function RecurringPage() {
  return (
    <DashboardLayout>
      <Recurring />
    </DashboardLayout>
  );
}

function Recurring() {
  const { user } = useUser();
  const toast = useToast();
  const cats = useCategories();
  const [today] = useState(() => toLocalISODate());
  const { data, error, reload } = useApi<{ recurring: RecurringDTO[] }>('/api/recurring');
  const fmt = (n: number) => formatMoney(n, user.currency);

  const [form, setForm] = useState({ description: '', amount: '', category: 'Rent', dayOfMonth: '1' });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setFields({});
    const amount = Number(form.amount);
    const day = Number(form.dayOfMonth);
    if (!form.amount.trim() || !Number.isFinite(amount)) return setFields({ amount: 'Enter an amount' });
    if (!Number.isInteger(day)) return setFields({ dayOfMonth: 'Pick a day from 1 to 28' });
    setBusy(true);
    try {
      await apiSend('/api/recurring', 'POST', {
        description: form.description,
        amount,
        category: form.category,
        dayOfMonth: day,
        startMonth: monthOf(nextCharge(day, today)),
      });
      toast.success(`Added. First charge ${formatDisplayDate(nextCharge(day, today))}.`);
      setForm((f) => ({ ...f, description: '', amount: '' }));
      reload();
    } catch (err) {
      if (err instanceof ClientApiError && err.fields) setFields(err.fields);
      else toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(r: RecurringDTO) {
    try {
      await apiSend(`/api/recurring/${r.id}`, 'PATCH', { isActive: !r.isActive });
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function remove(id: string) {
    try {
      await apiSend(`/api/recurring/${id}`, 'DELETE');
      toast.success('Recurring expense removed. Past charges stay in your list.');
      setConfirm(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const rules = data?.recurring ?? [];
  const monthly = rules.filter((r) => r.isActive).reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-12">
      <header>
        <p className="eyebrow">Recurring</p>
        <h1 className="page-title mt-2">Rent, subscriptions, the usual</h1>
        <p className="mt-2 text-muted">
          Each one is added to your expenses on its day. They appear when you open PennyWise on or after that date.
        </p>
      </header>

      {error && <p className="field-error" role="alert">{error}</p>}

      <section aria-label="Your recurring expenses">
        {data && rules.length === 0 && <p className="text-sm text-muted">Nothing recurring yet.</p>}
        {rules.length > 0 && (
          <>
            <p className="mb-2 text-sm text-muted">
              Active rules come to <span className="num font-medium text-ink">{fmt(monthly)}</span> a month.
            </p>
            <ul>
              {rules.map((r) => (
                <li key={r.id} className={`row-rule flex flex-wrap items-center justify-between gap-3 py-4 ${r.isActive ? '' : 'opacity-60'}`}>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{r.description}</p>
                    <p className="text-xs text-muted">
                      {r.category} · day {r.dayOfMonth}
                      {r.isActive ? ` · next ${formatDisplayDate(nextCharge(r.dayOfMonth, today))}` : ' · paused'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="num text-sm">{fmt(r.amount)}</span>
                    {confirm === r.id ? (
                      <span className="inline-flex gap-2">
                        <button className="btn btn-danger btn-sm" onClick={() => remove(r.id)}>Remove</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(null)}>Keep</button>
                      </span>
                    ) : (
                      <span className="inline-flex gap-3 text-sm">
                        <button className="link" onClick={() => toggle(r)}>{r.isActive ? 'Pause' : 'Resume'}</button>
                        <button className="link text-spend" onClick={() => setConfirm(r.id)}>Remove</button>
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-labelledby="add-recurring" className="panel p-5">
        <h2 id="add-recurring" className="section-title">Add a recurring expense</h2>
        <form onSubmit={add} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField className="sm:col-span-2" label="Description" value={form.description} onChange={set('description')} error={fields.description} placeholder="Rent" maxLength={120} />
          <TextField label={`Amount (${user.currency})`} inputMode="decimal" value={form.amount} onChange={set('amount')} error={fields.amount} />
          <SelectField label="Category" value={form.category} onChange={set('category')} error={fields.category}>
            {cats.names.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </SelectField>
          <TextField label="Day of month" inputMode="numeric" value={form.dayOfMonth} onChange={set('dayOfMonth')} error={fields.dayOfMonth} hint="1 to 28, so it exists in every month." />
          <div className="flex items-end">
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Adding…' : 'Add recurring expense'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
