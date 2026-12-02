import type { ReactNode } from 'react';
import { requireRole } from '@/features/auth/session.server';

/** User pages: /dashboard and /requests/* (admins are sent to /403). */
export default async function UserLayout({ children }: { children: ReactNode }) {
  await requireRole('USER');
  return children;
}
