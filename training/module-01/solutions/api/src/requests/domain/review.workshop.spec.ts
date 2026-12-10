// Module 1 — Case 1 (reference solution): decideReview() approval rules.
// Copy to apps/api/src/requests/domain/ and run: npx vitest run review.workshop
import { describe, expect, it } from 'vitest';
import { REQUEST_LIMITS } from './request.rules.js';
import { decideReview } from './review.js';

// Fixed time: the rule receives `now` as a parameter, so the test never depends on the clock.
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

    it('rejects a PENDING request and stores the trimmed reason', () => {
      const result = decideReview('PENDING', {
        decision: 'REJECT',
        reviewerId: REVIEWER_ID,
        reason: '  Budget exceeded  ',
        now: NOW,
      });

      expect(result).toEqual({
        ok: true,
        changes: {
          status: 'REJECTED',
          reviewedById: REVIEWER_ID,
          reviewedAt: NOW,
          rejectionReason: 'Budget exceeded',
        },
      });
    });

    it('ignores a reason sent with APPROVE (rejectionReason stays null)', () => {
      const result = decideReview('PENDING', {
        decision: 'APPROVE',
        reviewerId: REVIEWER_ID,
        reason: 'should not be saved',
        now: NOW,
      });

      expect(result).toMatchObject({
        ok: true,
        changes: { status: 'APPROVED', rejectionReason: null },
      });
    });
  });

  describe('edge case', () => {
    it('accepts a reason of exactly 500 characters (the limit)', () => {
      const reason = 'x'.repeat(REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH);

      const result = decideReview('PENDING', {
        decision: 'REJECT',
        reviewerId: REVIEWER_ID,
        reason,
        now: NOW,
      });

      expect(result).toMatchObject({ ok: true });
    });

    it('measures the limit after trimming (500 chars + surrounding spaces is still valid)', () => {
      const reason = `   ${'x'.repeat(REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH)}   `;

      const result = decideReview('PENDING', {
        decision: 'REJECT',
        reviewerId: REVIEWER_ID,
        reason,
        now: NOW,
      });

      expect(result).toMatchObject({ ok: true });
    });

    it('accepts a 1-character reason (shortest valid)', () => {
      const result = decideReview('PENDING', {
        decision: 'REJECT',
        reviewerId: REVIEWER_ID,
        reason: 'x',
        now: NOW,
      });

      expect(result).toMatchObject({ ok: true, changes: { rejectionReason: 'x' } });
    });
  });

  describe('error case', () => {
    it('returns REASON_TOO_LONG for a 501-character reason (limit + 1)', () => {
      const reason = 'x'.repeat(REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH + 1);

      const result = decideReview('PENDING', {
        decision: 'REJECT',
        reviewerId: REVIEWER_ID,
        reason,
        now: NOW,
      });

      expect(result).toEqual({ ok: false, error: 'REASON_TOO_LONG' });
    });

    it.each([
      ['missing', undefined],
      ['empty', ''],
      ['whitespace only', ' \t\n '],
    ])('returns REASON_REQUIRED when the reject reason is %s', (_label, reason) => {
      const result = decideReview('PENDING', {
        decision: 'REJECT',
        reviewerId: REVIEWER_ID,
        reason,
        now: NOW,
      });

      expect(result).toEqual({ ok: false, error: 'REASON_REQUIRED' });
    });

    it.each([
      ['APPROVED', 'APPROVE'],
      ['APPROVED', 'REJECT'],
      ['REJECTED', 'APPROVE'],
      ['REJECTED', 'REJECT'],
    ] as const)(
      'returns NOT_PENDING when the request is %s and the decision is %s',
      (status, decision) => {
        const result = decideReview(status, {
          decision,
          reviewerId: REVIEWER_ID,
          reason: 'valid reason',
          now: NOW,
        });

        expect(result).toEqual({ ok: false, error: 'NOT_PENDING' });
      },
    );

    it('checks the status before the reason (final request + empty reason -> NOT_PENDING)', () => {
      const result = decideReview('REJECTED', {
        decision: 'REJECT',
        reviewerId: REVIEWER_ID,
        reason: '',
        now: NOW,
      });

      expect(result).toEqual({ ok: false, error: 'NOT_PENDING' });
    });
  });
});
