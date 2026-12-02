/**
 * Session helpers shared by proxy.ts, server components and route handlers.
 *
 * The session cookie holds the API's JWT. The web app only *decodes* it to know
 * who is logged in (for redirects and showing the right menu). It does NOT verify
 * the signature — the NestJS API verifies the token on every call, and that is
 * the real security boundary.
 */
export const SESSION_COOKIE_NAME = 'rms_session';

export type Role = 'USER' | 'ADMIN';

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: Role;
}

interface TokenClaims {
  sub?: unknown;
  email?: unknown;
  name?: unknown;
  role?: unknown;
  exp?: unknown;
}

/** Returns the user inside a JWT, or null when the token is malformed or expired. */
export function readSessionUser(token: string | undefined, now = Date.now()): SessionUser | null {
  if (!token) {
    return null;
  }

  const payload = token.split('.')[1];
  if (!payload) {
    return null;
  }

  let claims: TokenClaims;
  try {
    claims = JSON.parse(decodeBase64Url(payload)) as TokenClaims;
  } catch {
    return null;
  }

  const { sub, email, name, role, exp } = claims;
  if (
    typeof sub !== 'number' ||
    typeof email !== 'string' ||
    typeof name !== 'string' ||
    (role !== 'USER' && role !== 'ADMIN') ||
    typeof exp !== 'number' ||
    exp * 1000 <= now
  ) {
    return null;
  }

  return { id: sub, email, name, role };
}

function decodeBase64Url(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
