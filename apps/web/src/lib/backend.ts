/**
 * Server-only helpers for the BFF route handlers (app/api/*).
 * The browser talks to these routes; only the Next.js server talks to the NestJS API.
 */
import { NextResponse } from 'next/server';

const DEFAULT_API_URL = 'http://localhost:4000/api';

/** Builds a URL on the NestJS API, e.g. backendUrl('requests/7'). */
export function backendUrl(path: string): URL {
  const base = (process.env.API_URL ?? DEFAULT_API_URL).replace(/\/+$/, '');
  return new URL(`${base}/${path}`);
}

export function sessionCookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true, // JavaScript in the page cannot read the token (limits XSS impact)
    sameSite: 'lax' as const, // not sent on cross-site POSTs (CSRF protection)
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: maxAgeSeconds,
  };
}

/**
 * CSRF defence in depth for state-changing requests: browsers send `Origin` and
 * `Sec-Fetch-Site`; reject requests that clearly come from another site.
 */
export function isSameOriginRequest(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return false;
  }
  const origin = request.headers.get('origin');
  if (!origin) {
    return true; // non-browser clients (curl, tests) cannot carry a victim's cookie
  }
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** JSON error in the same shape as the API's errors. */
export function errorResponse(statusCode: number, message: string): NextResponse {
  return NextResponse.json({ statusCode, message }, { status: statusCode });
}

export function backendUnavailable(): NextResponse {
  return errorResponse(502, 'The API server is not reachable');
}
