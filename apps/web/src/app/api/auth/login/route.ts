import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, type SessionUser } from '@/features/auth/session';
import {
  backendUnavailable,
  backendUrl,
  errorResponse,
  isSameOriginRequest,
  sessionCookieOptions,
} from '@/lib/backend';

interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: SessionUser;
}

/** BFF login: forwards credentials to the API and keeps the JWT in an httpOnly cookie. */
export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return errorResponse(403, 'Cross-site request blocked');
  }

  let upstream: Response;
  try {
    upstream = await fetch(backendUrl('auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await request.text(),
      redirect: 'error',
      cache: 'no-store',
    });
  } catch {
    return backendUnavailable();
  }

  if (!upstream.ok) {
    // Pass validation / invalid-credential / rate-limit errors through unchanged
    return new NextResponse(await upstream.text(), {
      status: upstream.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { accessToken, expiresIn, user } = (await upstream.json()) as LoginResponse;
  const response = NextResponse.json({ user });
  response.cookies.set(SESSION_COOKIE_NAME, accessToken, sessionCookieOptions(expiresIn));
  return response;
}
