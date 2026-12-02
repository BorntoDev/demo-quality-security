import { type NextRequest, NextResponse } from 'next/server';
import { canAccessPath, homePathFor, isPublicPath } from '@/features/auth/route-access';
import { readSessionUser, SESSION_COOKIE_NAME } from '@/features/auth/session';

/**
 * Optimistic route guard (runs before every page request):
 * - not logged in      -> /login?next=<page>
 * - wrong role         -> /403
 * - "/" or "/login"    -> the role's home page when already logged in
 *
 * This only improves UX. The API checks the token and role on every call,
 * and the page layouts check again on the server (requireRole).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const user = readSessionUser(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (pathname === '/login' && user) {
    return NextResponse.redirect(new URL(homePathFor(user.role), request.url));
  }
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (!user) {
    const loginUrl = new URL('/login', request.url);
    if (pathname !== '/') {
      loginUrl.searchParams.set('next', `${pathname}${search}`);
    }
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(SESSION_COOKIE_NAME); // drop an expired / malformed cookie
    return response;
  }

  if (pathname === '/') {
    return NextResponse.redirect(new URL(homePathFor(user.role), request.url));
  }
  if (!canAccessPath(user.role, pathname)) {
    return NextResponse.redirect(new URL('/403', request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Pages only: skip the BFF API routes, Next.js internals and static files
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.[\\w]+$).*)'],
};
