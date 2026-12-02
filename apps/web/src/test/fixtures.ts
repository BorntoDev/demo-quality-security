import type { SessionUser } from '@/features/auth/session';
import type { RequestItem } from '@/features/requests/types';

export const userAccount: SessionUser = {
  id: 2,
  email: 'user@example.com',
  name: 'Uma Patel',
  role: 'USER',
};

export const adminAccount: SessionUser = {
  id: 1,
  email: 'admin@example.com',
  name: 'Alex Morgan',
  role: 'ADMIN',
};

export function buildRequest(overrides: Partial<RequestItem> = {}): RequestItem {
  return {
    id: 7,
    code: 'REQ-0007',
    title: 'New laptop for development',
    description: 'My current laptop is six years old.',
    status: 'PENDING',
    createdBy: { id: 2, name: 'Uma Patel', email: 'user@example.com' },
    reviewedBy: null,
    rejectionReason: null,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    reviewedAt: null,
    ...overrides,
  };
}
