'use client';

import { createContext, type ReactNode, use } from 'react';
import type { SessionUser } from './session';

const SessionContext = createContext<SessionUser | null>(null);

/** Makes the logged-in user available to client components (set by the app layout). */
export function SessionProvider({ user, children }: { user: SessionUser; children: ReactNode }) {
  return <SessionContext value={user}>{children}</SessionContext>;
}

export function useSessionUser(): SessionUser {
  const user = use(SessionContext);
  if (!user) {
    throw new Error('useSessionUser must be used inside <SessionProvider>');
  }
  return user;
}
