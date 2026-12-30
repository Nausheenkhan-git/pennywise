'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DashboardLayout, { useUser } from '../../components/DashboardLayout';
import ExpenseForm from '../../components/ExpenseForm';
import { useCategories } from '../../components/useCategories';

export default function AddExpensePage() {
  return (
    <DashboardLayout>
      <AddExpense />
    </DashboardLayout>
  );
}

function AddExpense() {
  const { user } = useUser();
  const router = useRouter();
  const cats = useCategories();

  return (
    <div className="max-w-xl space-y-8">
      <header>
        <Link href="/expenses" className="link text-sm text-muted">
          ← Expenses
        </Link>
        <h1 className="page-title mt-3">Add an expense</h1>
      </header>
      {cats.ready ? (
        <ExpenseForm categories={cats.names} currency={user.currency} onSaved={() => router.push('/expenses')} />
      ) : (
        <div className="h-48 animate-pulse rounded-panel bg-rule/40" aria-busy="true" />
      )}
    </div>
  );
}
