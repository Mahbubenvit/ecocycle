import { NextResponse } from 'next/server';
import { getSessionCookie } from 'better-auth/cookies';

// Fast, optimistic gate: no session cookie => straight to /login.
// The real authorisation (role check) happens server-side in each dashboard layout + in Express.
export function middleware(request) {
  const cookie = getSessionCookie(request);
  if (!cookie) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ['/dashboard/:path*', '/operator/:path*', '/admin/:path*'] };
