'use client';

import { FileSearch, MessageSquareX, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { EmptyState, LoadingState, Skeleton } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page-header';
import { useSessionUser } from '@/features/auth/session-context';
import { formatDateTime } from '@/lib/format';
import { useApiQuery } from '@/lib/use-api-query';
import { requestsApi } from '../api';
import { canReview } from '../permissions';
import type { RequestItem } from '../types';
import { type ReviewAction, ReviewPanel } from './review-panel';
import { StatusBadge } from './status-badge';
import { StatusTimeline } from './status-timeline';

interface RequestDetailViewProps {
  requestId: number;
  back: { href: string; label: string };
  /** Shows a confirmation after creating the request (?created=1). */
  justCreated?: boolean;
}

export function RequestDetailView({ requestId, back, justCreated = false }: RequestDetailViewProps) {
  const user = useSessionUser();
  const query = useApiQuery(`request:${requestId}`, (signal) => requestsApi.get(requestId, signal));
  const [lastAction, setLastAction] = useState<ReviewAction | null>(null);

  if (query.status === 'loading') {
    return (
      <LoadingState label="Loading request…">
        <div className="space-y-6">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-9 w-2/3" />
          <div className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-64 lg:col-span-2" />
            <Skeleton className="h-64" />
          </div>
        </div>
      </LoadingState>
    );
  }

  if (query.status === 'error') {
    if (query.error.status === 404) {
      return (
        <Card>
          <EmptyState
            icon={FileSearch}
            title="Request not found"
            description="It may not exist, or you do not have access to it."
            action={<ButtonLink href={back.href} variant="secondary">{`Back to ${back.label.toLowerCase()}`}</ButtonLink>}
          />
        </Card>
      );
    }
    return (
      <Alert
        tone="error"
        title="Could not load this request"
        action={
          <Button variant="secondary" size="sm" onClick={query.reload} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Try again
          </Button>
        }
      >
        {query.error.message}
      </Alert>
    );
  }

  const request = query.data;
  return (
    <>
      <PageHeader
        back={back}
        eyebrow={request.code}
        title={request.title}
        actions={<StatusBadge status={request.status} className="px-3 py-1.5 text-sm" />}
      />

      <div className="space-y-4">
        {justCreated && !lastAction && (
          <Alert tone="success" title="Request submitted">
            An admin will review it soon. You can follow its status on this page.
          </Alert>
        )}
        {lastAction && (
          <Alert tone="success" title={lastAction === 'approved' ? 'Request approved' : 'Request rejected'}>
            {`${request.createdBy.name} can now see the decision.`}
          </Alert>
        )}
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card aria-labelledby="description-title">
            <CardHeader titleId="description-title" title="Description" />
            <p className="px-5 py-5 text-sm leading-relaxed whitespace-pre-wrap text-ink sm:px-6">
              {request.description}
            </p>
          </Card>

          {request.status === 'REJECTED' && request.rejectionReason && (
            <section
              aria-labelledby="rejection-title"
              className="flex gap-3 rounded-lg border border-rejected-border bg-rejected-bg p-5"
            >
              <MessageSquareX className="mt-0.5 size-5 shrink-0 text-rejected-icon" aria-hidden="true" />
              <div>
                <h2 id="rejection-title" className="text-sm font-semibold text-rejected-fg">
                  Reason for rejection
                </h2>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-ink">
                  {request.rejectionReason}
                </p>
              </div>
            </section>
          )}

          {canReview(user.role, request) && (
            <ReviewPanel
              onApprove={() => requestsApi.approve(request.id)}
              onReject={(reason) => requestsApi.reject(request.id, reason)}
              onReviewed={(updated: RequestItem, action) => {
                query.setData(updated);
                setLastAction(action);
              }}
            />
          )}
        </div>

        <div className="space-y-6">
          <Card aria-labelledby="details-title">
            <CardHeader titleId="details-title" title="Details" />
            <dl className="divide-y divide-line text-sm">
              <DetailRow label="Request ID" value={request.code} />
              <DetailRow label="Submitted by" value={request.createdBy.name} sub={request.createdBy.email} />
              <DetailRow label="Submitted at" value={formatDateTime(request.createdAt)} />
              <DetailRow label="Reviewed by" value={request.reviewedBy?.name ?? '—'} sub={request.reviewedBy?.email} />
              <DetailRow label="Reviewed at" value={request.reviewedAt ? formatDateTime(request.reviewedAt) : '—'} />
              <DetailRow label="Last updated" value={formatDateTime(request.updatedAt)} />
            </dl>
          </Card>

          <Card aria-labelledby="progress-title">
            <CardHeader titleId="progress-title" title="Progress" />
            <div className="px-5 py-5 sm:px-6">
              <StatusTimeline request={request} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function DetailRow({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 py-3 sm:px-6">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right">
        <span className="font-medium text-ink">{value}</span>
        {sub && <span className="block text-xs text-ink-subtle">{sub}</span>}
      </dd>
    </div>
  );
}
