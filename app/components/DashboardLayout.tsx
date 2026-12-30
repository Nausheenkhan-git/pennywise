'use client';

import Link from 'next/link';
import { createContext, useContext } from 'react';
import { useApi } from '../lib/client';
import type { UserDTO } from '../lib/types';
import Sidebar from './Sidebar';

type UserState = { user: UserDTO; reloadUser: () => void };
const UserContext = createContext<UserState | null>(null);

/** The signed-in user. Only available to children of DashboardLayout, which renders them once it is loaded. */
export function useUser(): UserState {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used inside DashboardLayout');
  return ctx;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { data, error, reload } = useApi<{ user: UserDTO }>('/api/me');

  return (
    <div className="min-h-screen">
      <Sidebar email={data?.user.email ?? ''} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:ml-60 lg:max-w-none lg:px-12 lg:py-12">
        <div className="mx-auto max-w-4xl">
          {data ? (
            <UserContext.Provider value={{ user: data.user, reloadUser: reload }}>{children}</UserContext.Provider>
          ) : error ? (
            <div className="panel p-6">
              <p className="font-medium">We couldn&apos;t load your account.</p>
              <p className="mt-1 text-sm text-muted">{error}</p>
              <div className="mt-4 flex gap-3">
                <button className="btn btn-primary btn-sm" onClick={reload}>
                  Try again
                </button>
                <Link className="btn btn-ghost btn-sm" href="/login">
                  Sign in
                </Link>
              </div>
            </div>
          ) : (
            <div aria-busy="true" aria-label="Loading" className="space-y-4">
              <div className="h-9 w-64 animate-pulse rounded-control bg-rule/60" />
              <div className="h-32 animate-pulse rounded-panel bg-rule/40" />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
