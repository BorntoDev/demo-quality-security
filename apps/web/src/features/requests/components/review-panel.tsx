'use client';

import { CircleCheck, CircleX } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { TextAreaField } from '@/components/ui/form-field';
import { toApiError } from '@/lib/http';
import type { RequestItem } from '../types';
import { REQUEST_LIMITS, validateRejectionReason } from '../validation';

export type ReviewAction = 'approved' | 'rejected';

interface ReviewPanelProps {
  onApprove: () => Promise<RequestItem>;
  onReject: (reason: string) => Promise<RequestItem>;
  onReviewed: (updated: RequestItem, action: ReviewAction) => void;
}

/** Approve / Reject controls. Rendered by the parent only when canReview() is true. */
export function ReviewPanel({ onApprove, onReject, onReviewed }: ReviewPanelProps) {
  const [isRejecting, setIsRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const [pending, setPending] = useState<'approve' | 'reject' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(action: 'approve' | 'reject') {
    setPending(action);
    setError(null);
    try {
      const updated = action === 'approve' ? await onApprove() : await onReject(reason);
      onReviewed(updated, action === 'approve' ? 'approved' : 'rejected');
    } catch (caught) {
      const apiError = toApiError(caught);
      setReasonError(apiError.fieldErrors.reason);
      setError(apiError.message);
      setPending(null);
    }
  }

  function confirmReject() {
    const message = validateRejectionReason(reason);
    setReasonError(message);
    if (!message) {
      void run('reject');
    }
  }

  return (
    <Card aria-labelledby="review-title" className="overflow-hidden">
      <div className="h-1.5 bg-brand-gradient-3" aria-hidden="true" />
      <CardHeader titleId="review-title" title="Review this request" description="This decision is final and cannot be changed." />
      <div className="space-y-4 p-5 sm:p-6">
        {error && <Alert tone="error">{error}</Alert>}

        {!isRejecting ? (
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="approve"
              className="flex-1"
              loading={pending === 'approve'}
              disabled={pending !== null}
              onClick={() => void run('approve')}
              icon={<CircleCheck className="size-4" aria-hidden="true" />}
            >
              Approve
            </Button>
            <Button
              variant="reject-outline"
              className="flex-1"
              disabled={pending !== null}
              onClick={() => setIsRejecting(true)}
              icon={<CircleX className="size-4" aria-hidden="true" />}
            >
              Reject
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <TextAreaField
              id="rejection-reason"
              label="Rejection reason"
              required
              rows={4}
              autoFocus
              placeholder="Explain why this request is rejected. The requester will see this."
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setReasonError(undefined);
              }}
              error={reasonError}
              hint={`${reason.trim().length}/${REQUEST_LIMITS.REJECTION_REASON_MAX_LENGTH} characters`}
              disabled={pending !== null}
            />
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                disabled={pending !== null}
                onClick={() => {
                  setIsRejecting(false);
                  setReason('');
                  setReasonError(undefined);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="reject"
                loading={pending === 'reject'}
                disabled={pending !== null}
                onClick={confirmReject}
              >
                Confirm rejection
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
