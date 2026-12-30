import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

// Optimistic gate: send visitors without a valid session cookie to /login before any
// page renders. Every API route still verifies the session itself, so this is a UX
// convenience, not the security boundary.
export async function proxy(req: NextRequest) {
  const token = req.cookies.get('pw_session')?.value;
  const secret = process.env.SESSION_SECRET;

  let valid = false;
  if (token && secret) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ['HS256'] });
      valid = true;
    } catch {
      valid = false;
    }
  }

  if (!valid) return NextResponse.redirect(new URL('/login', req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/expenses/:path*', '/budgets/:path*', '/recurring/:path*', '/profile/:path*'],
};
