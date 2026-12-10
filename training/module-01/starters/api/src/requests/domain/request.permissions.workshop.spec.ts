// Module 1 — Case 3 (starter): role / ownership permission rules.
// Copy to apps/api/src/requests/domain/ then: cd apps/api && npx vitest run request.permissions.workshop
// Reference: training/module-01/solutions/
import { describe, expect, it } from 'vitest';
import { canViewRequest, type Actor } from './request.permissions.js';

// Sample actors (ids are arbitrary test data).
const owner: Actor = { id: 2, role: 'USER' };
const otherUser: Actor = { id: 3, role: 'USER' };
// TODO: add `const admin: Actor = { id: 1, role: 'ADMIN' };` when a test needs it

const pendingOfOwner = { createdById: owner.id, status: 'PENDING' as const };

describe('canViewRequest', () => {
  it("denies another USER (no access to other people's data)", () => {
    // Arrange: otherUser + pendingOfOwner (above)
    // Act
    const allowed = canViewRequest(otherUser, pendingOfOwner);
    // Assert
    expect(allowed).toBe(false);
  });

  it.todo('allows the owner to view their own request');
  it.todo('allows an ADMIN to view any request');
});

describe('canCreateRequest', () => {
  it.todo('allows a USER / denies an ADMIN');
});

describe('canReviewRequest', () => {
  it.todo('allows an ADMIN to review a PENDING request');
  it.todo('denies an ADMIN when the request is already APPROVED / REJECTED');
  it.todo('denies the owner and other users');
});

describe('requestScopeFor', () => {
  it.todo('limits a USER to their own requests ({ createdById })');
  it.todo('gives an ADMIN an unrestricted scope ({})');
});
