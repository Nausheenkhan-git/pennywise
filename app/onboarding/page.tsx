'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import AuthShell from '../components/AuthShell';
import { SelectField, TextField } from '../components/fields';
import { apiSend, ClientApiError, errorMessage } from '../lib/client';
import { currencies } from '../lib/currency';

export default function OnboardingPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '', monthlyIncome: '', savingsGoal: '', currency: 'QAR' });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const income = Number(form.monthlyIncome);
    const goal = form.savingsGoal.trim() === '' ? 0 : Number(form.savingsGoal);
    const local: Record<string, string> = {};
    if (!form.monthlyIncome.trim() || !Number.isFinite(income)) local.monthlyIncome = 'Enter your monthly income';
    if (!Number.isFinite(goal)) local.savingsGoal = 'Enter a number';
    if (Object.keys(local).length) return setFields(local);

    setFields({});
    setBusy(true);
    try {
      await apiSend('/api/auth/register', 'POST', {
        email: form.email,
        password: form.password,
        monthlyIncome: income,
        savingsGoal: goal,
        currency: form.currency,
      });
      router.push('/dashboard');
    } catch (err) {
      if (err instanceof ClientApiError && err.fields) setFields(err.fields);
      else setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Two numbers to start: what comes in each month, and what you want to keep."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="link text-ink">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={fields.email} />
        <TextField label="Password" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} error={fields.password} hint="At least 10 characters." />
        <SelectField label="Currency" value={form.currency} onChange={set('currency')} error={fields.currency} hint="Used to label every amount. You can change it later; amounts are not converted.">
          {currencies.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} · {c.name}
            </option>
          ))}
        </SelectField>
        <TextField label="Monthly income" inputMode="decimal" value={form.monthlyIncome} onChange={set('monthlyIncome')} error={fields.monthlyIncome} placeholder="5000" />
        <TextField label="Monthly savings goal" inputMode="decimal" value={form.savingsGoal} onChange={set('savingsGoal')} error={fields.savingsGoal} placeholder="1000" hint="Optional. Leave blank for none." />
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
        <p className="text-xs text-muted">
          By creating an account you agree to the{' '}
          <Link href="/terms" className="link">
            terms
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="link">
            privacy policy
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  );
}
