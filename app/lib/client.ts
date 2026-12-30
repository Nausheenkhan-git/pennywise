'use client';

import { useCallback, useEffect, useState } from 'react';

export class ClientApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      credentials: 'same-origin',
      headers: { ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
    });
  } catch {
    throw new ClientApiError(0, 'Could not reach the server. Check your connection and try again.');
  }

  let body: { error?: string; fields?: Record<string, string> } | null = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (res.status === 401 && !url.startsWith('/api/auth/')) {
    window.location.assign('/login');
    throw new ClientApiError(401, 'Please sign in');
  }
  if (!res.ok) throw new ClientApiError(res.status, body?.error ?? 'Request failed', body?.fields);
  return body as T;
}

export const apiSend = <T>(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', data?: unknown) =>
  apiFetch<T>(url, { method, body: data === undefined ? undefined : JSON.stringify(data) });

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong';
}

type State<T> = { data?: T; error?: string; url?: string | null };

/** Fetches `url` (pass null to skip). Keeps showing old data while reloading. */
export function useApi<T>(url: string | null) {
  const [state, setState] = useState<State<T>>({});
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    apiFetch<T>(url)
      .then((data) => !cancelled && setState({ data, url }))
      .catch((err) => !cancelled && setState((s) => ({ data: s.data, error: errorMessage(err), url })));
    return () => {
      cancelled = true;
    };
  }, [url, tick]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  const loading = url !== null && state.url !== url;
  return { data: state.data, error: state.url === url ? state.error : undefined, loading, reload };
}
