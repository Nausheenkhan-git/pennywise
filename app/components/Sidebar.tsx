'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiSend } from '../lib/client';

const NAV = [
  { href: '/dashboard', label: 'Overview' },
  { href: '/expenses', label: 'Expenses' },
  { href: '/budgets', label: 'Budgets' },
  { href: '/recurring', label: 'Recurring' },
  { href: '/profile', label: 'Profile' },
];

export default function Sidebar({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await apiSend('/api/auth/logout', 'POST');
    } finally {
      router.push('/login');
    }
  }

  const nav = (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + '/');
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={`rounded-control px-3 py-2 text-sm ${
              active ? 'bg-ink font-medium text-paper' : 'text-muted hover:bg-surface hover:text-ink'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const account = (
    <div className="border-t border-rule pt-4">
      <p className="truncate text-xs text-muted" title={email}>
        {email}
      </p>
      <button onClick={signOut} disabled={signingOut} className="mt-2 text-sm underline decoration-rule underline-offset-4 hover:decoration-ink">
        {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
    </div>
  );

  return (
    <>
      {/* Mobile bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-rule bg-paper px-4 py-3 lg:hidden">
        <Link href="/dashboard" className="font-display text-xl font-semibold tracking-tight">
          PennyWise
        </Link>
        <button
          className="btn btn-ghost btn-sm"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </header>
      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[57px] z-20 flex flex-col gap-4 border-b border-rule bg-paper p-4 lg:hidden">
          {nav}
          {account}
        </div>
      )}

      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col justify-between border-r border-rule bg-paper p-6 lg:flex">
        <div className="flex flex-col gap-8">
          <Link href="/dashboard" className="font-display text-2xl font-semibold tracking-tight">
            PennyWise
          </Link>
          {nav}
        </div>
        {account}
      </aside>
    </>
  );
}
