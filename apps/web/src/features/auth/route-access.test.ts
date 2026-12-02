// Baseline security-related unit tests for redirects after login
import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from './route-access';

describe('safeRedirectPath', () => {
  it('keeps a same-site page the role may open', () => {
    expect(safeRedirectPath('/requests/7', 'USER')).toBe('/requests/7');
  });

  it.each(['https://evil.example', '//evil.example', '/\\evil.example', '/admin'])(
    'falls back to the home page for %s',
    (next) => {
      expect(safeRedirectPath(next, 'USER')).toBe('/dashboard');
    },
  );
});
