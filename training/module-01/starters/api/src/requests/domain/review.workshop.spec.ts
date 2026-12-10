// Module 1 — Case 1 (starter): decideReview() approval rules.
// Copy to apps/api/src/requests/domain/ then: cd apps/api && npx vitest run review.workshop
// Turn every it.todo into a real test (Arrange / Act / Assert). Reference: training/module-01/solutions/
import { describe, expect, it } from 'vitest';
import { decideReview } from './review.js';

const NOW = new Date('2026-12-02T10:00:00.000Z');
const REVIEWER_ID = 9;

describe('decideReview', () => {
  describe('happy path', () => {
    it('approves a PENDING request and records reviewer, time and no reason', () => {
      // Arrange
      const command = { decision: 'APPROVE' as const, reviewerId: REVIEWER_ID, now: NOW };

      // Act
      const result = decideReview('PENDING', command);

      // Assert
      expect(result).toEqual({
        ok: true,
        changes: {
          status: 'APPROVED',
          reviewedById: REVIEWER_ID,
          reviewedAt: NOW,
          rejectionReason: null,
        },
      });
    });

    it.todo('rejects a PENDING request and stores the trimmed reason');
  });

  describe('edge case', () => {
    it.todo('accepts a reason of exactly 500 characters (the limit)');
    it.todo('measures the limit after trimming (500 chars + surrounding spaces is still valid)');
  });

  describe('error case', () => {
    it.todo('returns REASON_TOO_LONG for a 501-character reason (limit + 1)');
    it.todo('returns REASON_REQUIRED when the reject reason is missing / empty / whitespace only');
    it.todo('returns NOT_PENDING when the request is already APPROVED or REJECTED');
  });
});
