import type { Role } from './session';

/** Pages anyone can open, logged in or not. */
export const PUBLIC_PATHS = ['/login', '/403'] as const;

export function isPublicPath(pathname: string): boolean {
  return (PUBLIC_PATHS as readonly string[]).includes(pathname);
}

/** Where each role lands after login. */
export function homePathFor(role: Role): string {
  return role === 'ADMIN' ? '/admin' : '/dashboard';
}

/**
 * The role a page requires, or null when any logged-in user may open it.
 * /admin/*                  -> ADMIN
 * /dashboard, /requests/*   -> USER
 */
export function requiredRoleFor(pathname: string): Role | null {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return 'ADMIN';
  }
  if (
    pathname === '/dashboard' ||
    pathname === '/requests' ||
    pathname.startsWith('/requests/')
  ) {
    return 'USER';
  }
  return null;
}

export function canAccessPath(role: Role, pathname: string): boolean {
  const required = requiredRoleFor(pathname);
  return required === null || required === role;
}

/**
 * Validates the `?next=` parameter used after login.
 * Only same-site paths the role may open are accepted — this prevents open redirects
 * such as /login?next=https://evil.example or //evil.example.
 */
export function safeRedirectPath(next: string | null | undefined, role: Role): string {
  const fallback = homePathFor(role);
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return fallback;
  }
  const pathname = next.split(/[?#]/)[0] ?? next;
  if (isPublicPath(pathname) || !canAccessPath(role, pathname)) {
    return fallback;
  }
  return next;
}
