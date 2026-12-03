// Who may do what — one place to read (and review) every permission rule.
import type { User } from '../types';
import type { StoredRequest } from './request-store';

export const canSubmitRequest = (user: User): boolean => user.role === 'USER';

export const canReviewRequests = (user: User): boolean => user.role === 'ADMIN';

export const canViewRequest = (user: User, request: StoredRequest): boolean =>
  user.role === 'ADMIN' || request.createdById === user.id;
