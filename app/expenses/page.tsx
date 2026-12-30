'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import DashboardLayout, { useUser } from '../components/DashboardLayout';
import { SelectField, TextField } from '../components/fields';
import { useToast } from '../components/Toast';
import { useCategories } from '../components/useCategories';
import { categoryColor } from '../lib/categories';
import { apiSend, errorMessage, useApi } from '../lib/client';
import { parseExpenseCsv, type ImportRow } from '../lib/csv';
import { formatMoney, formatNumber } from '../lib/currency';
import { formatDisplayDate } from '../lib/dates';
import type { ExpensePage } from '../lib/types';

const PAGE_SIZE = 25;
const EMPTY = { category: '', from: '', to: '', min: '', max: '', sort: 'date_desc' };

export default function ExpensesPage() {
  return (
    <DashboardLayout>
      <Expenses />
    </DashboardLayout>
  );
}

function Expenses() {
  const { user } = useUser();
  const toast = useToast();
  const cats = useCategories();
  const fileInput = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [importing, setImporting] = useState<{ rows: ImportRow[]; errors: string[]; name: string } | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  // Wait for a pause in typing before hitting the server.
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const query = useMemo(() => {
    const p = new URLSearchParams({ sort: filters.sort, page: String(page), pageSize: String(PAGE_SIZE) });
    if (q) p.set('q', q);
    for (const key of ['category', 'from', 'to', 'min', 'max'] as const) if (filters[key]) p.set(key, filters[key]);
    return p.toString();
  }, [filters, q, page]);

  const list = useApi<ExpensePage>(`/api/expenses?${query}`);
  const fmt = (n: number) => formatMoney(n, user.currency);
  const filtered = q !== '' || JSON.stringify({ ...filters, sort: '' }) !== JSON.stringify({ ...EMPTY, sort: '' });

  const update = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters((f) => ({ ...f, [key]: e.target.value }));
    setPage(1);
  };

  function clearFilters() {
    setSearch('');
    setQ('');
    setFilters(EMPTY);
    setPage(1);
  }

  async function remove(id: string) {
    try {
      await apiSend(`/api/expenses/${id}`, 'DELETE');
      toast.success('Expense deleted');
      setConfirmId(null);
      if (list.data && list.data.items.length === 1 && page > 1) setPage(page - 1);
      else list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1_000_000) return toast.error('That file is over 1 MB. Split it into smaller files.');
    const { rows, errors } = parseExpenseCsv(await file.text());
    if (rows.length > 1000) return toast.error('Import at most 1,000 rows at a time.');
    setImporting({ rows, errors, name: file.name });
  }

  async function confirmImport() {
    if (!importing) return;
    setImportBusy(true);
    try {
      const res = await apiSend<{ imported: number; remapped: number }>('/api/expenses/import', 'POST', { rows: importing.rows });
      toast.success(
        `Imported ${res.imported} expense${res.imported === 1 ? '' : 's'}${res.remapped ? `. ${res.remapped} with an unknown category went to Other.` : ''}`,
      );
      setImporting(null);
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setImportBusy(false);
    }
  }

  const data = list.data;
  const lastPage = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Expenses</p>
          <h1 className="page-title mt-2">Everything you&apos;ve spent</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/expenses/add" className="btn btn-primary">
            Add expense
          </Link>
          <button className="btn btn-ghost" onClick={() => fileInput.current?.click()}>
            Import CSV
          </button>
          <a className="btn btn-ghost" href="/api/expenses/export" download>
            Export CSV
          </a>
          <input ref={fileInput} type="file" accept=".csv,text/csv" className="sr-only" onChange={onFile} aria-label="Choose a CSV file to import" tabIndex={-1} />
        </div>
      </header>

      {importing && (
        <section className="panel p-5" aria-label="Import preview">
          <h2 className="section-title">Import {importing.name}</h2>
          <p className="mt-2 text-sm">
            {importing.rows.length} valid row{importing.rows.length === 1 ? '' : 's'}
            {importing.errors.length > 0 && <>, {importing.errors.length} skipped</>}.
          </p>
          <p className="hint">Expected columns: date (2026-12-31), description, amount, and optionally category.</p>
          {importing.errors.length > 0 && (
            <ul className="mt-3 list-disc pl-5 text-sm text-spend">
              {importing.errors.slice(0, 5).map((m) => (
                <li key={m}>{m}</li>
              ))}
              {importing.errors.length > 5 && <li>…and {importing.errors.length - 5} more</li>}
            </ul>
          )}
          <div className="mt-4 flex gap-2">
            <button className="btn btn-primary btn-sm" disabled={importing.rows.length === 0 || importBusy} onClick={confirmImport}>
              {importBusy ? 'Importing…' : `Import ${importing.rows.length} row${importing.rows.length === 1 ? '' : 's'}`}
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => setImporting(null)}>
              Cancel
            </button>
          </div>
        </section>
      )}

      <section aria-label="Filters" className="grid gap-3 sm:grid-cols-6">
        <TextField className="sm:col-span-2" label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Description" />
        <SelectField className="sm:col-span-2" label="Category" value={filters.category} onChange={update('category')}>
          <option value="">All categories</option>
          {cats.names.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectField>
        <SelectField className="sm:col-span-2" label="Sort by" value={filters.sort} onChange={update('sort')}>
          <option value="date_desc">Newest first</option>
          <option value="date_asc">Oldest first</option>
          <option value="amount_desc">Largest first</option>
          <option value="amount_asc">Smallest first</option>
        </SelectField>
        <TextField label="From" type="date" value={filters.from} onChange={update('from')} />
        <TextField label="To" type="date" value={filters.to} onChange={update('to')} />
        <TextField label="Min amount" inputMode="decimal" value={filters.min} onChange={update('min')} />
        <TextField label="Max amount" inputMode="decimal" value={filters.max} onChange={update('max')} />
        <div className="flex items-end sm:col-span-2">
          <button className="btn btn-ghost w-full" onClick={clearFilters} disabled={!filtered}>
            Clear
          </button>
        </div>
      </section>

      {list.error && (
        <div className="panel p-5">
          <p className="font-medium">Couldn&apos;t load expenses.</p>
          <p className="mt-1 text-sm text-muted">{list.error}</p>
          <button className="btn btn-primary btn-sm mt-3" onClick={list.reload}>
            Try again
          </button>
        </div>
      )}

      {data && (
        <p className="text-sm text-muted" aria-live="polite">
          {data.total} expense{data.total === 1 ? '' : 's'}
          {data.total > 0 && <> totalling <span className="num font-medium text-ink">{fmt(data.sum)}</span></>}
          {filtered && ' matching your filters'}
        </p>
      )}

      {data && data.items.length > 0 && (
        <div className={`overflow-x-auto ${list.loading ? 'opacity-60' : ''}`}>
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="table-head">
                <th scope="col" className="py-2 pr-4 font-medium">Date</th>
                <th scope="col" className="py-2 pr-4 font-medium">Description</th>
                <th scope="col" className="py-2 pr-4 font-medium">Category</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">{user.currency}</th>
                <th scope="col" className="py-2 text-right font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((e) => (
                <tr key={e.id} className="row-rule">
                  <td className="num whitespace-nowrap py-3 pr-4 text-muted">{formatDisplayDate(e.date)}</td>
                  <td className="max-w-[260px] truncate py-3 pr-4 font-medium">{e.description}</td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: categoryColor(e.category) }} />
                      {e.category}
                    </span>
                  </td>
                  <td className="num py-3 pr-4 text-right">{formatNumber(e.amount)}</td>
                  <td className="whitespace-nowrap py-3 text-right">
                    {confirmId === e.id ? (
                      <span className="inline-flex gap-2">
                        <button className="btn btn-danger btn-sm" onClick={() => remove(e.id)}>
                          Delete
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>
                          Keep
                        </button>
                      </span>
                    ) : (
                      <span className="inline-flex gap-3">
                        <Link href={`/expenses/edit/${e.id}`} className="link" aria-label={`Edit ${e.description}`}>
                          Edit
                        </Link>
                        <button className="link text-spend" onClick={() => setConfirmId(e.id)} aria-label={`Delete ${e.description}`}>
                          Delete
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.total === 0 && (
        <div className="panel p-8 text-center">
          <p className="font-display text-xl">{filtered ? 'Nothing matches those filters.' : 'No expenses yet.'}</p>
          <p className="mt-2 text-sm text-muted">{filtered ? 'Loosen a filter, or clear them all.' : 'Log your first one, even a coffee, or import a CSV.'}</p>
          {!filtered && (
            <Link href="/expenses/add" className="btn btn-primary mt-5">
              Add an expense
            </Link>
          )}
        </div>
      )}

      {data && data.total > data.pageSize && (
        <nav aria-label="Pagination" className="flex items-center justify-between text-sm">
          <span className="text-muted">
            {(page - 1) * data.pageSize + 1}–{Math.min(page * data.pageSize, data.total)} of {data.total}
          </span>
          <span className="flex gap-2">
            <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <button className="btn btn-ghost btn-sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </span>
        </nav>
      )}
    </div>
  );
}
