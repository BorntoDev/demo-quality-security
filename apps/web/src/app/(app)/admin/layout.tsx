import type { ReactNode } from 'react';
import { requireRole } from '@/features/auth/session.server';

/** Admin pages: /admin/* (users are sent to /403). */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireRole('ADMIN');
  return children;
}
