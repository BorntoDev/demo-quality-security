// Baseline unit tests for permission checks (Module 1 extends these).
import { describe, expect, it } from 'vitest';
import { canReviewRequest, canViewRequest } from './request.permissions.js';

const owner = { id: 2, role: 'USER' as const };
const otherUser = { id: 3, role: 'USER' as const };
const admin = { id: 1, role: 'ADMIN' as const };

describe('request permissions', () => {
  it('lets the owner and admins view a request, but not other users', () => {
    const request = { createdById: owner.id, status: 'PENDING' as const };

    expect(canViewRequest(owner, request)).toBe(true);
    expect(canViewRequest(admin, request)).toBe(true);
    expect(canViewRequest(otherUser, request)).toBe(false);
  });

  it('lets only admins review, and only pending requests', () => {
    expect(canReviewRequest(admin, { createdById: 2, status: 'PENDING' })).toBe(true);
    expect(canReviewRequest(admin, { createdById: 2, status: 'REJECTED' })).toBe(false);
    expect(canReviewRequest(owner, { createdById: 2, status: 'PENDING' })).toBe(false);
  });
});
