'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useState } from 'react';
import DashboardLayout, { useUser } from '../../../components/DashboardLayout';
import ExpenseForm from '../../../components/ExpenseForm';
import { useToast } from '../../../components/Toast';
import { useCategories } from '../../../components/useCategories';
import { apiSend, errorMessage, useApi } from '../../../lib/client';
import type { ExpenseDTO } from '../../../lib/types';

// Next 16 passes route params as a Promise, also to client pages.
export default function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <DashboardLayout>
      <EditExpense id={id} />
    </DashboardLayout>
  );
}

function EditExpense({ id }: { id: string }) {
  const { user } = useUser();
  const router = useRouter();
  const toast = useToast();
  const cats = useCategories();
  const { data, error, loading } = useApi<{ expense: ExpenseDTO }>(`/api/expenses/${encodeURIComponent(id)}`);
  const [confirming, setConfirming] = useState(false);

  async function remove() {
    try {
      await apiSend(`/api/expenses/${encodeURIComponent(id)}`, 'DELETE');
      toast.success('Expense deleted');
      router.push('/expenses');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div className="max-w-xl space-y-8">
      <header>
        <Link href="/expenses" className="link text-sm text-muted">
          ← Expenses
        </Link>
        <h1 className="page-title mt-3">Edit expense</h1>
      </header>

      {error && (
        <div className="panel p-5">
          <p className="font-medium">{error}</p>
          <Link href="/expenses" className="btn btn-primary btn-sm mt-3">
            Back to expenses
          </Link>
        </div>
      )}
      {loading && !data && <div className="h-48 animate-pulse rounded-panel bg-rule/40" aria-busy="true" />}

      {data && cats.ready && (
        <>
          <ExpenseForm
            initial={data.expense}
            categories={cats.names.includes(data.expense.category) ? cats.names : [...cats.names, data.expense.category]}
            currency={user.currency}
            submitLabel="Save changes"
            onSaved={() => router.push('/expenses')}
          />
          <div className="border-t border-rule pt-6">
            {confirming ? (
              <div className="flex items-center gap-3">
                <span className="text-sm">Delete this expense for good?</span>
                <button className="btn btn-danger btn-sm" onClick={remove}>
                  Delete
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>
                  Keep
                </button>
              </div>
            ) : (
              <button className="btn btn-danger btn-sm" onClick={() => setConfirming(true)}>
                Delete expense
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
