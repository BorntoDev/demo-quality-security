// Module 1 — Case 3 (reference solution): role / ownership permission rules.
// Copy to apps/api/src/requests/domain/ and run: npx vitest run request.permissions.workshop
import { describe, expect, it } from 'vitest';
import {
  canCreateRequest,
  canReviewRequest,
  canViewRequest,
  requestScopeFor,
  type Actor,
} from './request.permissions.js';

// Sample actors (ids are arbitrary test data).
const owner: Actor = { id: 2, role: 'USER' };
const otherUser: Actor = { id: 3, role: 'USER' };
const admin: Actor = { id: 1, role: 'ADMIN' };

const pendingOfOwner = { createdById: owner.id, status: 'PENDING' as const };

describe('canCreateRequest', () => {
  it('allows a USER to create a request', () => {
    expect(canCreateRequest(owner)).toBe(true);
  });

  it('denies an ADMIN (admins review, they do not submit)', () => {
    expect(canCreateRequest(admin)).toBe(false);
  });
});

describe('canViewRequest', () => {
  it('allows the owner to view their own request', () => {
    expect(canViewRequest(owner, pendingOfOwner)).toBe(true);
  });

  it('allows an ADMIN to view any request', () => {
    expect(canViewRequest(admin, pendingOfOwner)).toBe(true);
  });

  it("denies another USER (no access to other people's data)", () => {
    expect(canViewRequest(otherUser, pendingOfOwner)).toBe(false);
  });

  it("keeps the owner's access after the request is final", () => {
    expect(canViewRequest(owner, { createdById: owner.id, status: 'REJECTED' })).toBe(true);
  });
});

describe('canReviewRequest', () => {
  it('allows an ADMIN to review a PENDING request', () => {
    expect(canReviewRequest(admin, pendingOfOwner)).toBe(true);
  });

  it.each(['APPROVED', 'REJECTED'] as const)(
    'denies an ADMIN reviewing a request that is already %s',
    (status) => {
      expect(canReviewRequest(admin, { createdById: owner.id, status })).toBe(false);
    },
  );

  it('denies the owner reviewing their own PENDING request', () => {
    expect(canReviewRequest(owner, pendingOfOwner)).toBe(false);
  });

  it('denies another USER reviewing a PENDING request', () => {
    expect(canReviewRequest(otherUser, pendingOfOwner)).toBe(false);
  });
});

describe('requestScopeFor', () => {
  it('limits a USER to their own requests', () => {
    expect(requestScopeFor(owner)).toEqual({ createdById: owner.id });
  });

  it('gives an ADMIN an unrestricted scope', () => {
    expect(requestScopeFor(admin)).toEqual({});
  });
});
