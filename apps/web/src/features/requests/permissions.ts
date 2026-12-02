import type { Role } from '@/features/auth/session';
import type { RequestItem } from './types';

/**
 * Decides whether Approve / Reject buttons are shown.
 * This is UX only — the API enforces the same rule (RolesGuard + RequestsService).
 */
export function canReview(role: Role, request: Pick<RequestItem, 'status'>): boolean {
  return role === 'ADMIN' && request.status === 'PENDING';
}
