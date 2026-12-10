// Module 1 — Case 5 (reference solution): safeRedirectPath() blocks open redirects after login.
// Copy to apps/web/src/features/auth/ and run: npx vitest run route-access.workshop
import { describe, expect, it } from 'vitest';
import { canAccessPath, requiredRoleFor, safeRedirectPath } from './route-access';

describe('safeRedirectPath', () => {
  describe('happy path', () => {
    it.each([
      ['/requests/7', 'USER'],
      ['/requests?page=2&status=PENDING', 'USER'], // query string is kept
      ['/requests/7#history', 'USER'], // hash is kept
      ['/admin/requests', 'ADMIN'],
    ] as const)('keeps %s for %s', (next, role) => {
      expect(safeRedirectPath(next, role)).toBe(next);
    });
  });

  describe('edge case', () => {
    it.each([null, undefined, ''])('falls back to /dashboard when next is %j', (next) => {
      expect(safeRedirectPath(next, 'USER')).toBe('/dashboard');
    });

    it('falls back to /admin for an ADMIN without next', () => {
      expect(safeRedirectPath(null, 'ADMIN')).toBe('/admin');
    });

    it.each(['/login', '/403', '/login?next=/requests'])(
      'does not send a logged-in user back to the public page %s',
      (next) => {
        expect(safeRedirectPath(next, 'USER')).toBe('/dashboard');
      },
    );
  });

  describe('error case (attacks / wrong role)', () => {
    it.each([
      'https://evil.example',
      'http://evil.example/requests',
      '//evil.example', // protocol-relative URL
      '/\\evil.example', // browsers treat "\" like "/"
      '\\\\evil.example',
      'javascript:alert(1)',
      'requests/7', // relative path without leading slash
    ])('blocks %s and falls back to /dashboard', (next) => {
      expect(safeRedirectPath(next, 'USER')).toBe('/dashboard');
    });

    it.each(['/admin', '/admin/requests', '/admin?x=1'])('blocks a USER from %s', (next) => {
      expect(safeRedirectPath(next, 'USER')).toBe('/dashboard');
    });

    it.each(['/dashboard', '/requests/7'])('blocks an ADMIN from the USER page %s', (next) => {
      expect(safeRedirectPath(next, 'ADMIN')).toBe('/admin');
    });
  });
});

describe('requiredRoleFor / canAccessPath', () => {
  it.each([
    ['/admin', 'ADMIN'],
    ['/admin/requests/3', 'ADMIN'],
    ['/dashboard', 'USER'],
    ['/requests', 'USER'],
    ['/requests/new', 'USER'],
    ['/profile', null],
  ] as const)('%s requires %s', (pathname, expected) => {
    expect(requiredRoleFor(pathname)).toBe(expected);
  });

  it('does not treat a look-alike prefix as the admin area (/administrator)', () => {
    expect(requiredRoleFor('/administrator')).toBeNull();
    expect(canAccessPath('USER', '/administrator')).toBe(true);
  });
});
