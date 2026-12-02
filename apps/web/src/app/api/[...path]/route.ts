import { type NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/features/auth/session';
import { backendUnavailable, backendUrl, errorResponse, isSameOriginRequest } from '@/lib/backend';

/**
 * BFF proxy: /api/<path> -> NestJS API /api/<path>, with the JWT from the httpOnly cookie.
 *
 * Only the routes the UI needs are forwarded (allowlist). Anything else returns 404,
 * so the proxy cannot be used to reach other API routes or other hosts.
 */
const ALLOWED_ROUTES: ReadonlyArray<{ method: 'GET' | 'POST'; pattern: RegExp }> = [
  { method: 'GET', pattern: /^auth\/me$/ },
  { method: 'GET', pattern: /^dashboard\/summary$/ },
  { method: 'GET', pattern: /^requests$/ },
  { method: 'POST', pattern: /^requests$/ },
  { method: 'GET', pattern: /^requests\/\d+$/ },
  { method: 'POST', pattern: /^requests\/\d+\/(approve|reject)$/ },
];

type RouteParams = { params: Promise<{ path: string[] }> };

async function forward(request: NextRequest, { params }: RouteParams) {
  const path = (await params).path.join('/');
  const method = request.method as 'GET' | 'POST';

  if (!ALLOWED_ROUTES.some((route) => route.method === method && route.pattern.test(path))) {
    return errorResponse(404, 'Not found');
  }
  if (method === 'POST' && !isSameOriginRequest(request)) {
    return errorResponse(403, 'Cross-site request blocked');
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return errorResponse(401, 'Authentication required');
  }

  const url = backendUrl(path);
  url.search = request.nextUrl.search;

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      },
      body: method === 'POST' ? await request.text() : undefined,
      redirect: 'error',
      cache: 'no-store',
    });
  } catch {
    return backendUnavailable();
  }

  const response = new NextResponse(upstream.status === 204 ? null : await upstream.text(), {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      'X-Request-Id': upstream.headers.get('x-request-id') ?? '',
    },
  });
  if (upstream.status === 401) {
    response.cookies.delete(SESSION_COOKIE_NAME); // expired / invalid token
  }
  return response;
}

export { forward as GET, forward as POST };
