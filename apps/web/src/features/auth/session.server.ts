import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { homePathFor } from './route-access';
import { readSessionUser, type Role, SESSION_COOKIE_NAME, type SessionUser } from './session';

/** Server components / route handlers only. */
export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE_NAME)?.value;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  return readSessionUser(await getSessionToken());
}

/**
 * Server-side page guard (defence in depth — proxy.ts already redirects optimistically).
 * Redirects to /login without a session and to /403 when the role does not match.
 */
export async function requireRole(role?: Role): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }
  if (role && user.role !== role) {
    redirect('/403');
  }
  return user;
}

export async function redirectToHome(): Promise<never> {
  const user = await getSessionUser();
  redirect(user ? homePathFor(user.role) : '/login');
}
