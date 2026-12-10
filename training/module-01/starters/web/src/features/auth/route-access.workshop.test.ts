// Module 1 — Case 5 (starter): safeRedirectPath() blocks open redirects after login.
// Copy to apps/web/src/features/auth/ then: cd apps/web && npx vitest run route-access.workshop
// Reference: training/module-01/solutions/
import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from './route-access';

describe('safeRedirectPath', () => {
  describe('happy path', () => {
    it('keeps /requests/7 for USER', () => {
      // Arrange
      const next = '/requests/7';

      // Act
      const target = safeRedirectPath(next, 'USER');

      // Assert
      expect(target).toBe('/requests/7');
    });

    it.todo('keeps the query string and hash (/requests?page=2, /requests/7#history)');
    it.todo('keeps /admin/requests for ADMIN');
  });

  describe('edge case', () => {
    it.todo('falls back to the home page when next is null / undefined / ""');
    it.todo('does not send a logged-in user back to /login or /403');
  });

  describe('error case (attacks / wrong role)', () => {
    it.each(['https://evil.example'])('blocks %s and falls back to /dashboard', (next) => {
      expect(safeRedirectPath(next, 'USER')).toBe('/dashboard');
    });

    it.todo('blocks //evil.example, /\\evil.example, javascript:alert(1)');
    it.todo('blocks a USER from /admin and an ADMIN from /dashboard');
  });
});
