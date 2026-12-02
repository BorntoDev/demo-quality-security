// Baseline unit tests for the approval rules (Module 1 extends these).
import { describe, expect, it } from 'vitest';
import { decideReview } from './review.js';

const NOW = new Date('2026-12-02T10:00:00.000Z');

describe('decideReview', () => {
  it('approves a pending request and records reviewer + time', () => {
    const result = decideReview('PENDING', { decision: 'APPROVE', reviewerId: 1, now: NOW });

    expect(result).toEqual({
      ok: true,
      changes: { status: 'APPROVED', reviewedById: 1, reviewedAt: NOW, rejectionReason: null },
    });
  });

  it('requires a rejection reason that is not only whitespace', () => {
    const result = decideReview('PENDING', {
      decision: 'REJECT',
      reviewerId: 1,
      reason: '   ',
      now: NOW,
    });

    expect(result).toEqual({ ok: false, error: 'REASON_REQUIRED' });
  });

  it('does not allow reviewing a request twice', () => {
    const result = decideReview('APPROVED', {
      decision: 'REJECT',
      reviewerId: 1,
      reason: 'x',
      now: NOW,
    });

    expect(result).toEqual({ ok: false, error: 'NOT_PENDING' });
  });
});
