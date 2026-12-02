import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/features/auth/session';
import { errorResponse, isSameOriginRequest } from '@/lib/backend';

/**
 * Logout removes the session cookie. JWTs are stateless, so a copied token stays
 * valid until it expires (JWT_EXPIRES_IN_SECONDS) — a trade-off discussed in Module 5.
 */
export function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return errorResponse(403, 'Cross-site request blocked');
  }
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
