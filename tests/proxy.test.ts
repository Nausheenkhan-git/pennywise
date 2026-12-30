import { SignJWT } from 'jose';
import { NextRequest } from 'next/server';
import { beforeAll, describe, expect, it } from 'vitest';

const SECRET = 'test-secret-test-secret-test-secret-123';

beforeAll(() => {
  process.env.SESSION_SECRET = SECRET;
});

const sign = (secret = SECRET) =>
  new SignJWT({ v: 0 }).setProtectedHeader({ alg: 'HS256' }).setSubject('u1').setExpirationTime('1h').sign(new TextEncoder().encode(secret));

const request = (path: string, token?: string) =>
  new NextRequest(`http://localhost${path}`, { headers: token ? { cookie: `pw_session=${token}` } : {} });

describe('proxy', () => {
  it('redirects visitors with no cookie to /login', async () => {
    const { proxy } = await import('@/proxy');
    const res = await proxy(request('/dashboard'));
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe('http://localhost/login');
  });

  it('redirects a cookie signed with the wrong secret, and a garbage cookie', async () => {
    const { proxy } = await import('@/proxy');
    expect((await proxy(request('/expenses', await sign('another-secret-another-secret-12345')))).status).toBe(307);
    expect((await proxy(request('/expenses', 'not.a.jwt'))).status).toBe(307);
  });

  it('lets a validly signed session through', async () => {
    const { proxy } = await import('@/proxy');
    const res = await proxy(request('/budgets', await sign()));
    expect(res.status).toBe(200);
    expect(res.headers.get('location')).toBeNull();
  });
});
