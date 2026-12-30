'use client';

import { useState } from 'react';
import { apiSend, ClientApiError, errorMessage } from '../lib/client';
import { toLocalISODate } from '../lib/dates';
import type { ExpenseDTO } from '../lib/types';
import { SelectField, TextField } from './fields';
import { useToast } from './Toast';

type Props = {
  categories: string[];
  currency: string;
  initial?: ExpenseDTO;
  submitLabel?: string;
  onSaved: () => void;
  /** Lay the fields out in one row, for the dashboard quick-add. */
  inline?: boolean;
};

export default function ExpenseForm({ categories, currency, initial, submitLabel = 'Save expense', onSaved, inline }: Props) {
  const toast = useToast();
  const [description, setDescription] = useState(initial?.description ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [category, setCategory] = useState(initial?.category ?? 'Food');
  const [date, setDate] = useState(() => initial?.date ?? toLocalISODate());
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFields({});
    const parsed = Number(amount);
    if (!amount.trim() || !Number.isFinite(parsed)) {
      setFields({ amount: 'Enter an amount' });
      return;
    }
    setSaving(true);
    try {
      const body = { description, amount: parsed, category, date };
      if (initial) await apiSend(`/api/expenses/${initial.id}`, 'PUT', body);
      else await apiSend('/api/expenses', 'POST', body);
      toast.success(initial ? 'Expense updated' : 'Expense added');
      if (!initial) {
        setDescription('');
        setAmount('');
      }
      onSaved();
    } catch (err) {
      if (err instanceof ClientApiError && err.fields) setFields(err.fields);
      else toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className={inline ? 'grid gap-3 sm:grid-cols-6' : 'space-y-4'}>
      <TextField
        className={inline ? 'sm:col-span-2' : ''}
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={fields.description}
        maxLength={120}
        placeholder="Lunch at the canteen"
        autoComplete="off"
      />
      <TextField
        className={inline ? 'sm:col-span-1' : ''}
        label={`Amount (${currency})`}
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        error={fields.amount}
        inputMode="decimal"
        placeholder="0.00"
        autoComplete="off"
      />
      <SelectField
        className={inline ? 'sm:col-span-1' : ''}
        label="Category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        error={fields.category}
      >
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </SelectField>
      <TextField
        className={inline ? 'sm:col-span-1' : ''}
        label="Date"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        error={fields.date}
      />
      <div className={inline ? 'flex items-end sm:col-span-1' : 'pt-2'}>
        <button type="submit" className={`btn btn-primary ${inline ? 'w-full' : ''}`} disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
