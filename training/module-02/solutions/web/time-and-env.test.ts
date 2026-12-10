// CASE 3 — Web: MSW, time and env (training/module-02/3_case_web_msw.md)
// Copy to: apps/web/src/lib/time-and-env.test.ts
//
// Two ways to control non-deterministic values in the web app:
//   1. Time  — readSessionUser(token, now = Date.now()) takes "now" as a parameter (DI by default argument)
//              → pass a fixed number. Fallback when the code has no parameter: vi.useFakeTimers + vi.setSystemTime.
//   2. Env   — backendUrl() / sessionCookieOptions() read process.env when called
//              → vi.stubEnv(...) + vi.unstubAllEnvs() so the next test sees the original values.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readSessionUser } from '@/features/auth/session';
import { backendUrl, sessionCookieOptions } from './backend';

const EXP = Date.parse('2026-12-02T10:00:00.000Z') / 1000; // token expiry (JWT exp is in seconds)

/** Builds an unsigned JWT-shaped string — the web app only decodes it (the API verifies it). */
function tokenWith(claims: Record<string, unknown>): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none' })}.${encode(claims)}.signature`;
}

const token = tokenWith({ sub: 2, email: 'user@example.com', name: 'User', role: 'USER', exp: EXP });

describe('readSessionUser — time passed in as a parameter', () => {
  it('accepts the token one second before it expires', () => {
    expect(readSessionUser(token, (EXP - 1) * 1000)).toMatchObject({ id: 2, role: 'USER' });
  });

  it('rejects the token at the exact expiry second', () => {
    expect(readSessionUser(token, EXP * 1000)).toBeNull();
  });

  it('uses the system clock when no time is passed (fake timers)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date((EXP + 60) * 1000)); // one minute after expiry
    try {
      expect(readSessionUser(token)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('backend helpers — environment variables', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('builds API URLs from API_URL and drops trailing slashes', () => {
    vi.stubEnv('API_URL', 'http://api.internal:4000/api///');

    expect(backendUrl('requests/7').toString()).toBe('http://api.internal:4000/api/requests/7');
  });

  it('falls back to localhost when API_URL is not set', () => {
    vi.stubEnv('API_URL', undefined);

    expect(backendUrl('health').toString()).toBe('http://localhost:4000/api/health');
  });

  it.each([
    ['true', true],
    ['false', false],
    ['TRUE', false],
  ])('COOKIE_SECURE=%s → secure: %s', (value, expected) => {
    vi.stubEnv('COOKIE_SECURE', value);

    expect(sessionCookieOptions(3600)).toMatchObject({ httpOnly: true, secure: expected });
  });
});
