import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, readJson, route } from '@/app/lib/api';

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('http://app.test/api/x', {
    method: 'POST',
    headers: { host: 'app.test', 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

afterEach(() => vi.restoreAllMocks());

describe('route wrapper', () => {
  it('blocks cross-origin writes before the handler runs', async () => {
    const handler = vi.fn(async () => Response.json({ ok: true }));
    const res = await route(handler)(post({}, { origin: 'https://evil.example' }), undefined);
    expect(res.status).toBe(403);
    expect(handler).not.toHaveBeenCalled();
  });

  it('allows same-origin writes and GETs without an Origin header', async () => {
    const ok = route(async () => Response.json({ ok: true }));
    expect((await ok(post({}, { origin: 'http://app.test' }), undefined)).status).toBe(200);
    expect((await ok(new Request('http://app.test/api/x'), undefined)).status).toBe(200);
  });

  it('turns validation failures into 400 with per-field messages', async () => {
    const schema = z.object({ amount: z.number({ error: 'Enter an amount' }) });
    const res = await route(async (req) => {
      await readJson(req, schema);
      return Response.json({});
    })(post({ amount: 'x' }), undefined);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'Enter an amount', fields: { amount: 'Enter an amount' } });
  });

  it('rejects malformed JSON with 400', async () => {
    const res = await route(async (req) => {
      await readJson(req, z.object({}));
      return Response.json({});
    })(post('{not json'), undefined);
    expect(res.status).toBe(400);
  });

  it('passes ApiError status and message through', async () => {
    const res = await route(async () => {
      throw new ApiError(404, 'Expense not found');
    })(new Request('http://app.test/api/x'), undefined);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toBe('Expense not found');
  });

  it('hides unexpected errors and never logs request bodies', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await route(async () => {
      throw new Error('relation "Expense" does not exist');
    })(post({ secret: 'hunter2-card-1234' }), undefined);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('relation');
    expect(JSON.stringify(spy.mock.calls)).not.toContain('hunter2');
  });
});
