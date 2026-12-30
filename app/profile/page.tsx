'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import DashboardLayout, { useUser } from '../components/DashboardLayout';
import { SelectField, TextField } from '../components/fields';
import { useToast } from '../components/Toast';
import { useCategories } from '../components/useCategories';
import { useTheme } from '../context/ThemeContext';
import { apiSend, ClientApiError, errorMessage, useApi } from '../lib/client';
import { currencies, formatMoney } from '../lib/currency';
import { formatDisplayDate, monthOf, toLocalISODate } from '../lib/dates';
import type { StatsDTO } from '../lib/types';

export default function ProfilePage() {
  return (
    <DashboardLayout>
      <Profile />
    </DashboardLayout>
  );
}

function Profile() {
  return (
    <div className="space-y-14">
      <header>
        <p className="eyebrow">Profile</p>
        <h1 className="page-title mt-2">Your account</h1>
      </header>
      <NumbersSection />
      <AppearanceSection />
      <CategoriesSection />
      <DataSection />
      <PasswordSection />
      <DeleteSection />
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-t border-rule pt-8 lg:grid-cols-3">
      <div>
        <h2 className="section-title">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      <div className="lg:col-span-2">{children}</div>
    </section>
  );
}

function NumbersSection() {
  const { user, reloadUser } = useUser();
  const toast = useToast();
  const [today] = useState(() => toLocalISODate());
  const stats = useApi<StatsDTO>(`/api/stats?month=${monthOf(today)}&today=${today}`);
  const [form, setForm] = useState({ monthlyIncome: String(user.monthlyIncome), savingsGoal: String(user.savingsGoal), currency: user.currency });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setFields({});
    const income = Number(form.monthlyIncome);
    const goal = Number(form.savingsGoal || 0);
    if (!form.monthlyIncome.trim() || !Number.isFinite(income)) return setFields({ monthlyIncome: 'Enter your monthly income' });
    if (!Number.isFinite(goal)) return setFields({ savingsGoal: 'Enter a number' });
    setBusy(true);
    try {
      await apiSend('/api/me', 'PATCH', { monthlyIncome: income, savingsGoal: goal, currency: form.currency });
      toast.success('Saved');
      reloadUser();
    } catch (err) {
      if (err instanceof ClientApiError && err.fields) setFields(err.fields);
      else toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const months = stats.data?.months ?? [];
  return (
    <Section title="Income and goal" description={`Signed in as ${user.email}. Member since ${formatDisplayDate(user.createdAt.slice(0, 10))}.`}>
      <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField label={`Monthly income (${form.currency})`} inputMode="decimal" value={form.monthlyIncome} onChange={set('monthlyIncome')} error={fields.monthlyIncome} />
        <TextField label={`Monthly savings goal (${form.currency})`} inputMode="decimal" value={form.savingsGoal} onChange={set('savingsGoal')} error={fields.savingsGoal} />
        <SelectField
          className="sm:col-span-2"
          label="Currency"
          value={form.currency}
          onChange={set('currency')}
          error={fields.currency}
          hint="Changes the label on every amount. Existing amounts are not converted, so only change it if they were entered in the new currency."
        >
          {currencies.map((c) => (
            <option key={c.code} value={c.code}>{c.code} · {c.name}</option>
          ))}
        </SelectField>
        <div className="sm:col-span-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
      {user.savingsGoal > 0 && months.length > 0 && (
        <p className="mt-6 text-sm text-muted">
          You met your goal of {formatMoney(user.savingsGoal, user.currency)} in{' '}
          <span className="font-medium text-ink">{stats.data?.monthsGoalMet}</span> of {months.length} month{months.length === 1 ? '' : 's'} tracked.
        </p>
      )}
    </Section>
  );
}

function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  return (
    <Section title="Appearance" description="Applies on this device.">
      <div className="inline-flex rounded-control border border-rule p-1" role="group" aria-label="Theme">
        {(['light', 'dark'] as const).map((t) => (
          <button
            key={t}
            aria-pressed={theme === t}
            onClick={() => setTheme(t)}
            className={`rounded-[4px] px-4 py-1.5 text-sm capitalize ${theme === t ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}
          >
            {t}
          </button>
        ))}
      </div>
    </Section>
  );
}

function CategoriesSection() {
  const toast = useToast();
  const cats = useCategories();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiSend('/api/categories', 'POST', { name });
      setName('');
      cats.reload();
    } catch (err) {
      setError(err instanceof ClientApiError && err.fields?.name ? err.fields.name : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    try {
      await apiSend(`/api/categories/${id}`, 'DELETE');
      toast.success('Category removed. Its expenses moved to Other.');
      setConfirm(null);
      cats.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <Section title="Categories" description="Add your own on top of the built-in ones. Removing one moves its expenses to Other.">
      {cats.custom.length > 0 && (
        <ul className="mb-5">
          {cats.custom.map((c) => (
            <li key={c.id} className="row-rule flex items-center justify-between py-2.5 text-sm">
              <span>{c.name}</span>
              {confirm === c.id ? (
                <span className="inline-flex gap-2">
                  <button className="btn btn-danger btn-sm" onClick={() => remove(c.id)}>Remove</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(null)}>Keep</button>
                </span>
              ) : (
                <button className="link text-spend" onClick={() => setConfirm(c.id)} aria-label={`Remove ${c.name}`}>Remove</button>
              )}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={add} noValidate className="flex items-start gap-3">
        <TextField className="flex-1" label="New category" value={name} onChange={(e) => setName(e.target.value)} error={error} maxLength={30} placeholder="Family support" />
        <button type="submit" className="btn btn-primary mt-[26px]" disabled={busy || !name.trim()}>Add</button>
      </form>
    </Section>
  );
}

function DataSection() {
  return (
    <Section title="Your data" description="Everything you have entered belongs to you.">
      <a className="btn btn-ghost" href="/api/expenses/export" download>
        Export all expenses (CSV)
      </a>
    </Section>
  );
}

function PasswordSection() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setFields({});
    setBusy(true);
    try {
      await apiSend('/api/me/password', 'PATCH', form);
      toast.success('Password changed. Other devices have been signed out.');
      setForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      if (err instanceof ClientApiError && err.fields) setFields(err.fields);
      else toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Section title="Password">
      <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField label="Current password" type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))} error={fields.currentPassword} />
        <TextField label="New password" type="password" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))} error={fields.newPassword} hint="At least 10 characters." />
        <div className="sm:col-span-2">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</button>
        </div>
      </form>
    </Section>
  );
}

function DeleteSection() {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function remove(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await apiSend('/api/me', 'DELETE', { password });
      router.push('/');
    } catch (err) {
      setError(err instanceof ClientApiError && err.fields?.password ? err.fields.password : errorMessage(err));
      toast.error('Account not deleted');
      setBusy(false);
    }
  }

  return (
    <Section title="Delete account" description="Permanently removes your account and every expense, budget and recurring rule. This cannot be undone.">
      {open ? (
        <form onSubmit={remove} noValidate className="max-w-sm space-y-3">
          <TextField label="Confirm with your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={error} />
          <div className="flex gap-2">
            <button type="submit" className="btn btn-danger" disabled={busy || !password}>{busy ? 'Deleting…' : 'Delete everything'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button className="btn btn-danger" onClick={() => setOpen(true)}>Delete my account</button>
      )}
    </Section>
  );
}
