/**
 * Approval rules: decides what a review changes, without touching the database.
 * The current time is passed in (`now`) so tests are deterministic.
 */
import { canTransition, REQUEST_LIMITS, RequestStatus } from './request.rules.js';

export type ReviewDecision = 'APPROVE' | 'REJECT';

export interface ReviewCommand {
  decision: ReviewDecision;
  reviewerId: number;
  /** Required when decision is REJECT. */
  reason?: string;
  now: Date;
}

export interface ReviewChanges {
  status: typeof RequestStatus.APPROVED | typeof RequestStatus.REJECTED;
  reviewedById: number;
  reviewedAt: Date;
  rejectionReason: string | null;
}

export type ReviewError = 'NOT_PENDING' | 'REASON_REQUIRED' | 'REASON_TOO_LONG';

export type ReviewResult = { ok: true; changes: ReviewChanges } | { ok: false; error: ReviewError };

export function decideReview(currentStatus: RequestStatus, command: ReviewCommand): ReviewResult {
  const targetStatus =
    command.decision === 'APPROVE' ? RequestStatus.APPROVED : RequestStatus.REJECTED;

  if (!canTransition(currentStatus, targetStatus)) {
    return { ok: false, error: 'NOT_PENDING' };
  }

  if (command.decision === 'APPROVE') {
    return {
      ok: true,
      changes: {
        status: RequestStatus.APPROVED,
        reviewedById: command.reviewerId,
        reviewedAt: command.now,
        rejectionReason: null,
      },
    };
  }

  const reason = command.reason?.trim() ?? '';
  if (reason.length === 0) {
    return { ok: false, error: 'REASON_REQUIRED' };
  }
  if (reason.length > REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH) {
    return { ok: false, error: 'REASON_TOO_LONG' };
  }

  return {
    ok: true,
    changes: {
      status: RequestStatus.REJECTED,
      reviewedById: command.reviewerId,
      reviewedAt: command.now,
      rejectionReason: reason,
    },
  };
}
