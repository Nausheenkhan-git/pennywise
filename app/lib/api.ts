import { NextResponse } from 'next/server';
import { ZodError, type ZodType } from 'zod';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const json = <T>(data: T, status = 200) => NextResponse.json(data, { status });

function assertSameOrigin(req: Request) {
  if (req.method === 'GET' || req.method === 'HEAD') return;
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  let originHost = '';
  try {
    originHost = new URL(origin).host;
  } catch {
    // fall through to rejection
  }
  if (!host || originHost !== host) throw new ApiError(403, 'Cross-origin request blocked');
}

/**
 * Wraps a route handler: same-origin check on writes, uniform error responses,
 * and server-side logging that never includes request bodies.
 */
export function route<C = unknown>(handler: (req: Request, ctx: C) => Promise<Response>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      assertSameOrigin(req);
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message, fields: err.fields }, { status: err.status });
      }
      if (err instanceof ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of err.issues) {
          const key = issue.path.join('.') || 'form';
          if (!fields[key]) fields[key] = issue.message;
        }
        const first = Object.values(fields)[0] ?? 'Invalid input';
        return NextResponse.json({ error: first, fields }, { status: 400 });
      }
      console.error('[api]', req.method, new URL(req.url).pathname, err instanceof Error ? err.message : 'unknown error');
      return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }
  };
}

export async function readJson<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, 'Request body must be valid JSON');
  }
  return schema.parse(body);
}

export function parseQuery<T>(url: string, schema: ZodType<T>): T {
  const params: Record<string, string> = {};
  new URL(url).searchParams.forEach((value, key) => {
    if (value !== '') params[key] = value;
  });
  return schema.parse(params);
}
